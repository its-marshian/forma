import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { CodeProvider, createCodeProviderClient } from '@onlook/code-provider';
import { SandboxTemplates, Templates } from '@onlook/constants';

import {
    createSandbox,
    createSandboxFromGit,
    getPreviewUrl,
    isDaytonaSandbox,
    pauseSandbox,
    startSandboxSession,
    stopSandbox,
} from '@/server/sandbox-host';
import { createTRPCRouter, protectedProcedure } from '../../trpc';
import { listAccessibleSandboxIds, verifySandboxAccess } from './helper';

const MAX_RETRY_ATTEMPTS = 3;

async function withRetries<T>(label: string, fn: () => Promise<T>): Promise<T> {
    let lastError: Error | null = null;
    for (let attempt = 1; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error instanceof Error ? error : new Error(String(error));
            if (attempt < MAX_RETRY_ATTEMPTS) {
                await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }
    throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to ${label} after ${MAX_RETRY_ATTEMPTS} attempts: ${lastError?.message}`,
        cause: lastError,
    });
}

export const sandboxRouter = createTRPCRouter({
    create: protectedProcedure
        .input(
            z.object({
                title: z.string().optional(),
            }),
        )
        .mutation(async ({ input }) => {
            const template = SandboxTemplates[Templates.EMPTY_NEXTJS];
            const { sandboxId } = await createSandbox({
                sourceId: template.id,
                title: input.title || 'Lathe Test Sandbox',
                description: 'Test sandbox for Lathe sync engine',
                tags: ['lathe-test'],
            });
            return {
                sandboxId,
                previewUrl: await getPreviewUrl(sandboxId, template.port),
            };
        }),

    /** Returns `{ provider, session }`; the browser picks its client from `provider`. */
    start: protectedProcedure
        .input(
            z.object({
                sandboxId: z.string(),
            }),
        )
        .mutation(async ({ input, ctx }) => {
            await verifySandboxAccess(ctx.db, ctx.user.id, input.sandboxId);
            return startSandboxSession(input.sandboxId, ctx.user.id);
        }),
    /**
     * Public preview URL of a sandbox (same URL the canvas iframe loads). No ownership check:
     * preview URLs are public and were previously computed in the browser.
     */
    previewUrl: protectedProcedure
        .input(z.object({ sandboxId: z.string(), port: z.number().int().positive().default(3000) }))
        .query(({ input }) => getPreviewUrl(input.sandboxId, input.port)),
    hibernate: protectedProcedure
        .input(
            z.object({
                sandboxId: z.string(),
            }),
        )
        .mutation(async ({ input, ctx }) => {
            await verifySandboxAccess(ctx.db, ctx.user.id, input.sandboxId);
            await pauseSandbox(input.sandboxId);
        }),
    list: protectedProcedure.input(z.object({ sandboxId: z.string() })).query(async ({ input, ctx }) => {
        await verifySandboxAccess(ctx.db, ctx.user.id, input.sandboxId);
        if (isDaytonaSandbox(input.sandboxId)) {
            return [];
        }
        const provider = await createCodeProviderClient(CodeProvider.CodeSandbox, {
            providerOptions: { codesandbox: { sandboxId: input.sandboxId } },
        });
        try {
            const res = await provider.listProjects({});
            // TODO future iteration of code provider abstraction will need this code to be refactored
            if ('projects' in res) {
                // `listProjects` returns the entire account's sandboxes. Scope the
                // result to the caller's own so this can't enumerate other tenants'
                // sandboxes (the input id doesn't constrain the provider output).
                const accessible = await listAccessibleSandboxIds(ctx.db, ctx.user.id);
                const projectList = res.projects as Array<{ id: string }>;
                return projectList.filter((project) => accessible.has(project.id));
            }
            return [];
        } finally {
            await provider.destroy().catch(() => {});
        }
    }),
    fork: protectedProcedure
        .input(
            z.object({
                sandbox: z.object({
                    id: z.string(),
                    port: z.number(),
                }),
                config: z
                    .object({
                        title: z.string().optional(),
                        tags: z.array(z.string()).optional(),
                    })
                    .optional(),
            }),
        )
        .mutation(async ({ input, ctx }) => {
            // Forking a sandbox tied to another user's project would clone their
            // source tree. Templates / fresh sandboxes resolve to no project and
            // are allowed (blank-project + local-import flows fork a template).
            await verifySandboxAccess(ctx.db, ctx.user.id, input.sandbox.id);
            return withRetries('create sandbox', async () => {
                const { sandboxId } = await createSandbox({
                    sourceId: input.sandbox.id,
                    title: input.config?.title,
                    tags: input.config?.tags,
                });
                return {
                    sandboxId,
                    previewUrl: await getPreviewUrl(sandboxId, input.sandbox.port),
                };
            });
        }),
    delete: protectedProcedure
        .input(
            z.object({
                sandboxId: z.string(),
            }),
        )
        .mutation(async ({ input, ctx }) => {
            await verifySandboxAccess(ctx.db, ctx.user.id, input.sandboxId);
            await stopSandbox(input.sandboxId);
        }),
    createFromGitHub: protectedProcedure
        .input(
            z.object({
                repoUrl: z.string(),
                branch: z.string(),
            }),
        )
        .mutation(async ({ input }) => {
            const DEFAULT_PORT = 3000;
            return withRetries('create GitHub sandbox', async () => {
                const { sandboxId } = await createSandboxFromGit(input.repoUrl, input.branch);
                return {
                    sandboxId,
                    previewUrl: await getPreviewUrl(sandboxId, DEFAULT_PORT),
                };
            });
        }),
});
