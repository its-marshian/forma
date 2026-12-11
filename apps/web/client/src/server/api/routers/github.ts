import { createSandboxFromGit, getPreviewUrl } from '@/server/sandbox-host';
import {
    detectProject,
    findImportableApps,
    isAppFolder,
    packageJsonPaths,
    type ImportableApp,
    type ProjectDetection,
} from '@/utils/git/detect-project';
import { isValidBranchName, isValidRepoName, parseRepoUrl, repoWebUrl } from '@/utils/git/github-remote';
import { branches, users, type DrizzleDb } from '@onlook/db';
import {
    createInstallationOctokit,
    createRepoContentsToken,
    generateInstallationUrl,
    userCanAccessInstallation,
} from '@onlook/github';
import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../trpc';
import { verifyBranchAccess } from './project/helper';
import { assertProUser } from './subscription/plan';

const repoName = z.string().refine(isValidRepoName, 'Invalid repository name');
const branchName = z.string().refine(isValidBranchName, 'Invalid branch name');

/** The branch; callers check access first (`verifyBranchAccess`). */
const getBranch = async (db: DrizzleDb, branchId: string) => {
    const branch = await db.query.branches.findFirst({ where: eq(branches.id, branchId) });
    if (!branch) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Branch not found' });
    }
    return branch;
};

/** The linked repository, read through the current user's own installation. */
const getLinkedRepo = async (db: DrizzleDb, userId: string, branchId: string) => {
    const branch = await getBranch(db, branchId);
    const ref = branch.gitRepoUrl ? parseRepoUrl(branch.gitRepoUrl) : null;
    if (!ref || !branch.gitBranch) {
        throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'This branch is not linked to a GitHub repository' });
    }
    const { octokit, installationId } = await getUserGitHubInstallation(db, userId);
    try {
        const { data } = await octokit.rest.repos.get({ owner: ref.owner, repo: ref.repo });
        return { ref, gitBranch: branch.gitBranch, repositoryId: data.id, installationId };
    } catch (error) {
        throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Your GitHub connection cannot reach this repository',
            cause: error,
        });
    }
};

const getUserGitHubInstallation = async (db: DrizzleDb, userId: string) => {
    const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
        columns: { githubInstallationId: true }
    });

    if (!user?.githubInstallationId) {
        throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: 'GitHub App installation required',
        });
    }
    return {
        octokit: createInstallationOctokit(user.githubInstallationId),
        installationId: user.githubInstallationId
    };
};

type InstallationOctokit = ReturnType<typeof createInstallationOctokit>;

/** The repository (through the user's installation) and whether Lathe can open it. */
const inspectRepository = async (octokit: InstallationOctokit, owner: string, repo: string) => {
    let data;
    try {
        ({ data } = await octokit.rest.repos.get({ owner, repo }));
    } catch (error) {
        throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Your GitHub connection cannot reach this repository',
            cause: error,
        });
    }
    const where = { owner: data.owner.login, repo: data.name, ref: data.default_branch };
    const readFile = async (path: string): Promise<string | null> => {
        try {
            const { data: file } = await octokit.rest.repos.getContent({ ...where, path });
            if (!Array.isArray(file) && file.type === 'file' && 'content' in file) {
                return Buffer.from(file.content, 'base64').toString('utf8');
            }
        } catch {
            // Missing or unreadable.
        }
        return null;
    };

    const packageJson = await readFile('package.json');
    const detection: ProjectDetection = detectProject(packageJson);
    if (detection.supported) {
        const apps: ImportableApp[] = [{ path: '', kind: detection.kind, hasTailwind: detection.hasTailwind }];
        return { repo: data, detection, apps };
    }

    // Not an app at the top: look for apps in its folders (monorepos such as apps/web).
    let apps: ImportableApp[] = [];
    try {
        const { data: tree } = await octokit.rest.git.getTree({ owner: where.owner, repo: where.repo, tree_sha: where.ref, recursive: 'true' });
        const paths = packageJsonPaths(tree.tree.flatMap((entry) => (entry.type === 'blob' && entry.path ? [entry.path] : [])));
        const files = await Promise.all(
            paths.filter((path) => path !== 'package.json').map(async (path) => ({ path, text: await readFile(path) })),
        );
        apps = findImportableApps(files.flatMap((file) => (file.text === null ? [] : [{ path: file.path, text: file.text }])));
    } catch {
        // An empty repository has no tree; report what the top showed.
    }
    return { repo: data, detection, apps };
};

export const githubRouter = createTRPCRouter({
    /** Whether Lathe can open a repository: a Next.js website or an Expo app. Creates nothing. */
    inspectRepo: protectedProcedure
        .input(z.object({ owner: repoName, repo: repoName }))
        .query(async ({ ctx, input }) => {
            const { octokit } = await getUserGitHubInstallation(ctx.db, ctx.user.id);
            const { repo, detection, apps } = await inspectRepository(octokit, input.owner, input.repo);
            return { detection, apps, private: repo.private, branch: repo.default_branch };
        }),

    /**
     * Clone a repository the user's installation can reach into a new sandbox (private ones with a
     * short-lived token for that repository only). The caller then creates the project and links it.
     */
    importRepo: protectedProcedure
        .input(
            z.object({
                owner: repoName,
                repo: repoName,
                /** Folder of the app to open, from inspectRepo's apps ('' for the top). */
                appPath: z.string().max(200).refine(isAppFolder).default(''),
            }),
        )
        .mutation(async ({ ctx, input }) => {
            const { octokit, installationId } = await getUserGitHubInstallation(ctx.db, ctx.user.id);
            const { repo, apps } = await inspectRepository(octokit, input.owner, input.repo);
            const app = apps.find((candidate) => candidate.path === input.appPath);
            if (!app) {
                throw new TRPCError({
                    code: 'BAD_REQUEST',
                    message: 'Lathe can open Next.js websites and Expo apps only',
                });
            }
            const ref = { owner: repo.owner.login, repo: repo.name };
            const branch = repo.default_branch;
            if (!isValidRepoName(ref.owner) || !isValidRepoName(ref.repo) || !isValidBranchName(branch)) {
                throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unsupported repository or branch name' });
            }
            const token = repo.private ? (await createRepoContentsToken(installationId, repo.id)).token : undefined;
            const mobileApp = app.kind === 'expo';
            const { sandboxId, port } = await createSandboxFromGit({
                repoUrl: `${repoWebUrl(ref)}.git`,
                branch,
                mobileApp,
                token,
                appPath: app.path,
            });
            return {
                sandboxId,
                previewUrl: await getPreviewUrl(sandboxId, port),
                mobileApp,
                hasTailwind: app.hasTailwind,
                appPath: app.path,
                ...ref,
                branch,
                name: repo.name,
                description: repo.description,
            };
        }),

    validate: protectedProcedure
        .input(
            z.object({
                owner: z.string(),
                repo: z.string()
            }),
        )
        .mutation(async ({ input, ctx }) => {
            const { octokit } = await getUserGitHubInstallation(ctx.db, ctx.user.id);
            const { data } = await octokit.rest.repos.get({ owner: input.owner, repo: input.repo });
            return {
                branch: data.default_branch,
                isPrivateRepo: data.private
            };
        }),
    getRepo: protectedProcedure
        .input(
            z.object({
                owner: z.string(),
                repo: z.string()
            }),
        )
        .query(async ({ input, ctx }) => {
            const { octokit } = await getUserGitHubInstallation(ctx.db, ctx.user.id);
            const { data } = await octokit.rest.repos.get({
                owner: input.owner,
                repo: input.repo
            });
            return data;
        }),

    getOrganizations: protectedProcedure
        .query(async ({ ctx }) => {
            try {
                const { octokit, installationId } = await getUserGitHubInstallation(ctx.db, ctx.user.id);

                // Get installation details to determine account type
                const installation = await octokit.rest.apps.getInstallation({
                    installation_id: parseInt(installationId, 10),
                });

                // If installed on an organization, return that organization
                if (installation.data.account && 'type' in installation.data.account && installation.data.account.type === 'Organization') {
                    return [{
                        id: installation.data.account.id,
                        login: 'login' in installation.data.account ? installation.data.account.login : (installation.data.account as any).name || '',
                        avatar_url: installation.data.account.avatar_url,
                        description: undefined, // Organizations don't have descriptions in this context
                    }];
                }

                // If installed on a user account, return empty (no organizations)
                return [];
            } catch (error) {
                throw new TRPCError({
                    code: 'FORBIDDEN',
                    message: 'GitHub App installation is invalid or has been revoked',
                    cause: error
                });
            }
        }),
    getRepoFiles: protectedProcedure
        .input(
            z.object({
                owner: z.string(),
                repo: z.string(),
                path: z.string().default(''),
                ref: z.string().optional() // branch, tag, or commit SHA
            })
        )
        .query(async ({ input, ctx }) => {
            const { octokit } = await getUserGitHubInstallation(ctx.db, ctx.user.id);
            const { data } = await octokit.rest.repos.getContent({
                owner: input.owner,
                repo: input.repo,
                path: input.path,
                ...(input.ref && { ref: input.ref })
            });
            return data;
        }),
    generateInstallationUrl: protectedProcedure
        .input(
            z.object({
                redirectUrl: z.string().optional(),
            }).optional()
        )
        .mutation(async ({ input, ctx }) => {
            const { url, state } = generateInstallationUrl({
                redirectUrl: input?.redirectUrl,
                state: ctx.user.id, // Use user ID as state for CSRF protection
            });

            return { url, state };
        }),

    checkGitHubAppInstallation: protectedProcedure
        .query(async ({ ctx }): Promise<string | null> => {
            try {
                const { octokit, installationId } = await getUserGitHubInstallation(ctx.db, ctx.user.id);
                await octokit.rest.apps.getInstallation({
                    installation_id: parseInt(installationId, 10),
                });
                return installationId;
            } catch (error) {
                console.error('Error checking GitHub App installation:', error);
                throw new TRPCError({
                    code: 'FORBIDDEN',
                    message: error instanceof Error ? error.message : 'GitHub App installation is invalid or has been revoked',
                    cause: error
                });
            }
        }),

    // Repository fetching using GitHub App installation (required)
    getRepositoriesWithApp: protectedProcedure
        .input(
            z.object({
                username: z.string().optional(),
            }).optional()
        )
        .query(async ({ ctx }) => {
            try {
                const { octokit, installationId } = await getUserGitHubInstallation(ctx.db, ctx.user.id);

                const { data } = await octokit.rest.apps.listReposAccessibleToInstallation({
                    installation_id: parseInt(installationId, 10),
                    per_page: 100,
                    page: 1,
                });

                // Transform to match reference implementation pattern
                return data.repositories.map(repo => ({
                    id: repo.id,
                    name: repo.name,
                    full_name: repo.full_name,
                    description: repo.description,
                    private: repo.private,
                    default_branch: repo.default_branch,
                    clone_url: repo.clone_url,
                    html_url: repo.html_url,
                    updated_at: repo.updated_at,
                    owner: {
                        login: repo.owner.login,
                        avatar_url: repo.owner.avatar_url,
                    },
                }));
            } catch (error) {
                throw new TRPCError({
                    code: 'FORBIDDEN',
                    message: 'GitHub App installation is invalid or has been revoked. Please reinstall the GitHub App.',
                    cause: error
                });
            }
        }),
    handleInstallationCallbackUrl: protectedProcedure
        .input(
            z.object({
                installationId: z.string().regex(/^\d+$/),
                setupAction: z.string(),
                state: z.string(),
                /** GitHub's OAuth code, sent when the app asks for user authorization on install. */
                code: z.string().min(1),
            })
        )
        .mutation(async ({ input, ctx }) => {
            // Validate state parameter matches current user ID for CSRF protection
            if (input.state !== ctx.user.id) {
                throw new TRPCError({
                    code: 'BAD_REQUEST',
                    message: 'Invalid state parameter',
                });
            }
            // Installation ids are guessable: only save one the GitHub user can reach, or anyone
            // could read (and, with push, write) another person's repositories.
            let canAccess = false;
            try {
                canAccess = await userCanAccessInstallation(input.code, input.installationId);
            } catch (error) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Could not check the GitHub installation',
                    cause: error,
                });
            }
            if (!canAccess) {
                throw new TRPCError({
                    code: 'FORBIDDEN',
                    message: 'This GitHub installation does not belong to your GitHub account',
                });
            }

            // Update user's GitHub installation ID
            try {
                await ctx.db.update(users)
                    .set({ githubInstallationId: input.installationId })
                    .where(eq(users.id, ctx.user.id));

                return {
                    success: true,
                    message: 'GitHub App installation completed successfully',
                    installationId: input.installationId,
                };

            } catch (error) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Failed to update GitHub installation',
                    cause: error,
                });
            }
        }),


    /** The GitHub repository and branch a project branch is linked to, if any. */
    getBranchLink: protectedProcedure
        .input(z.object({ branchId: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
            await verifyBranchAccess(ctx.db, ctx.user.id, input.branchId);
            const branch = await getBranch(ctx.db, input.branchId);
            const ref = branch.gitRepoUrl ? parseRepoUrl(branch.gitRepoUrl) : null;
            if (!ref || !branch.gitBranch) return null;
            return { ...ref, url: repoWebUrl(ref), branch: branch.gitBranch, lastPushedSha: branch.gitCommitSha };
        }),

    /** Link a project branch to a repository the user's installation can write to. */
    linkRepo: protectedProcedure
        .input(z.object({
            branchId: z.string().uuid(),
            owner: repoName,
            repo: repoName,
            /** Defaults to the repository's default branch. */
            branch: branchName.optional(),
        }))
        .mutation(async ({ ctx, input }) => {
            await verifyBranchAccess(ctx.db, ctx.user.id, input.branchId);
            const { octokit } = await getUserGitHubInstallation(ctx.db, ctx.user.id);
            let repo;
            try {
                ({ data: repo } = await octokit.rest.repos.get({ owner: input.owner, repo: input.repo }));
            } catch (error) {
                throw new TRPCError({
                    code: 'FORBIDDEN',
                    message: 'Your GitHub connection cannot reach this repository',
                    cause: error,
                });
            }
            const ref = { owner: repo.owner.login, repo: repo.name };
            const gitBranch = input.branch ?? repo.default_branch;
            if (!isValidRepoName(ref.owner) || !isValidRepoName(ref.repo) || !isValidBranchName(gitBranch)) {
                throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unsupported repository or branch name' });
            }
            await ctx.db
                .update(branches)
                .set({ gitRepoUrl: repoWebUrl(ref), gitBranch, gitCommitSha: null, updatedAt: new Date() })
                .where(eq(branches.id, input.branchId));
            return { ...ref, url: repoWebUrl(ref), branch: gitBranch };
        }),

    unlinkRepo: protectedProcedure
        .input(z.object({ branchId: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
            await verifyBranchAccess(ctx.db, ctx.user.id, input.branchId);
            await ctx.db
                .update(branches)
                .set({ gitRepoUrl: null, gitBranch: null, gitCommitSha: null, updatedAt: new Date() })
                .where(eq(branches.id, input.branchId));
            return { success: true };
        }),

    /**
     * A one-hour token that can only read and write the linked repository's contents, for the
     * editor to push or pull from the sandbox.
     */
    createRepoToken: protectedProcedure
        .input(z.object({ branchId: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
            await verifyBranchAccess(ctx.db, ctx.user.id, input.branchId);
            const { ref, gitBranch, repositoryId, installationId } = await getLinkedRepo(
                ctx.db,
                ctx.user.id,
                input.branchId,
            );
            // Exporting code (here: pushing to GitHub) is a Pro feature.
            await assertProUser(ctx.db, ctx.user.id, 'Pushing to GitHub');
            const { token, expiresAt } = await createRepoContentsToken(installationId, repositoryId);
            return { ...ref, branch: gitBranch, token, expiresAt };
        }),

    /** Remember the commit last pushed to the linked branch. */
    recordPush: protectedProcedure
        .input(z.object({ branchId: z.string().uuid(), commitSha: z.string().regex(/^[0-9a-f]{40}$/) }))
        .mutation(async ({ ctx, input }) => {
            await verifyBranchAccess(ctx.db, ctx.user.id, input.branchId);
            await ctx.db
                .update(branches)
                .set({ gitCommitSha: input.commitSha, updatedAt: new Date() })
                .where(eq(branches.id, input.branchId));
            return { success: true };
        }),
});