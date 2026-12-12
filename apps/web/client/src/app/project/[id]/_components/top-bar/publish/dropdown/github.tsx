import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { friendlyError } from '@/utils/friendly-error';
import { compareUrl, sideBranchName, type GitRemoteOutcome } from '@/utils/git/github-remote';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@onlook/ui/select';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

const NEW_REPO_URL = 'https://github.com/new';

/** The last line git printed, to explain a failure without dumping the whole log. */
const lastLine = (outcome: GitRemoteOutcome) => outcome.output.split('\n').filter(Boolean).at(-1);

/**
 * Save the active branch to a GitHub repository and bring GitHub's changes back. Pushes never
 * overwrite: if GitHub has commits Lathe doesn't, the push goes to a new branch instead.
 */
export const GitHubSection = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const utils = api.useUtils();
    const branchId = editorEngine.branches.activeBranch.id;
    const git = editorEngine.branches.activeSandbox.gitManager;

    const installation = api.github.checkGitHubAppInstallation.useQuery(undefined, { retry: false });
    const isConnected = !!installation.data;
    const link = api.github.getBranchLink.useQuery({ branchId }, { enabled: isConnected });
    const repos = api.github.getRepositoriesWithApp.useQuery(undefined, {
        enabled: isConnected && link.data === null,
        retry: false,
    });
    const installUrl = api.github.generateInstallationUrl.useMutation();
    const linkRepo = api.github.linkRepo.useMutation();
    const unlinkRepo = api.github.unlinkRepo.useMutation();
    const createToken = api.github.createRepoToken.useMutation();
    const recordPush = api.github.recordPush.useMutation();

    const [selectedRepo, setSelectedRepo] = useState<string>('');
    const [busy, setBusy] = useState<'push' | 'pull' | null>(null);

    const connect = async () => {
        try {
            const { url } = await installUrl.mutateAsync({});
            window.open(url, '_blank');
        } catch (error) {
            toast.error(t(transKeys.editor.publish.github.connectFailed), { description: friendlyError(error) });
        }
    };

    const linkSelected = async () => {
        const [owner, repo] = selectedRepo.split('/');
        if (!owner || !repo) return;
        try {
            await linkRepo.mutateAsync({ branchId, owner, repo });
            await utils.github.getBranchLink.invalidate({ branchId });
        } catch (error) {
            toast.error(t(transKeys.editor.publish.github.linkFailed), { description: friendlyError(error) });
        }
    };

    const unlink = async () => {
        try {
            await unlinkRepo.mutateAsync({ branchId });
            await utils.github.getBranchLink.invalidate({ branchId });
        } catch (error) {
            toast.error(t(transKeys.editor.publish.github.unlinkFailed), { description: friendlyError(error) });
        }
    };

    /** Saves a checkpoint if there are unsaved changes, so git has something to send or protect. */
    const commitPending = async (message: string) => {
        const status = await git.getStatus();
        if (status && status.files.length > 0) {
            const result = await git.createCommit(message);
            if (!result.success) throw new Error(result.error ?? 'Commit failed');
        }
    };

    const reportFailure = (outcome: GitRemoteOutcome) => {
        const description = lastLine(outcome);
        if (outcome.kind === 'auth') {
            toast.error(t(transKeys.editor.publish.github.accessDenied), { description });
        } else {
            toast.error(t(transKeys.editor.publish.github.failed), { description });
        }
    };

    const push = async () => {
        setBusy('push');
        try {
            const remote = await createToken.mutateAsync({ branchId });
            const ref = { owner: remote.owner, repo: remote.repo };
            await commitPending(t(transKeys.editor.publish.github.commitMessage));
            const outcome = await git.pushToGitHub(ref, remote.branch, remote.token);
            if (outcome.kind === 'ok') {
                const sha = await git.headSha();
                if (sha) await recordPush.mutateAsync({ branchId, commitSha: sha });
                await utils.github.getBranchLink.invalidate({ branchId });
                toast.success(t(transKeys.editor.publish.github.pushed, { branch: remote.branch }));
                return;
            }
            if (outcome.kind !== 'diverged') {
                reportFailure(outcome);
                return;
            }
            // GitHub moved on without us: keep both by pushing to a side branch.
            const side = sideBranchName(new Date());
            const sideOutcome = await git.pushToGitHub(ref, side, remote.token);
            if (sideOutcome.kind !== 'ok') {
                reportFailure(sideOutcome);
                return;
            }
            toast.success(t(transKeys.editor.publish.github.pushedToSide, { branch: side }), {
                description: t(transKeys.editor.publish.github.pushedToSideHint, { branch: remote.branch }),
                action: {
                    label: t(transKeys.editor.publish.github.compare),
                    onClick: () => window.open(compareUrl(ref, remote.branch, side), '_blank'),
                },
                duration: 15000,
            });
        } catch (error) {
            toast.error(t(transKeys.editor.publish.github.failed), { description: friendlyError(error) });
        } finally {
            setBusy(null);
        }
    };

    const pull = async () => {
        setBusy('pull');
        try {
            const remote = await createToken.mutateAsync({ branchId });
            await commitPending(t(transKeys.editor.publish.github.beforePullMessage));
            const outcome = await git.pullFromGitHub(
                { owner: remote.owner, repo: remote.repo },
                remote.branch,
                remote.token,
            );
            if (outcome.kind === 'ok') {
                toast.success(t(transKeys.editor.publish.github.pulled));
            } else if (outcome.kind === 'diverged') {
                toast.error(t(transKeys.editor.publish.github.pullDiverged), {
                    description: t(transKeys.editor.publish.github.pullDivergedHint),
                });
            } else if (outcome.kind === 'missing') {
                toast.error(t(transKeys.editor.publish.github.pullMissing, { branch: remote.branch }));
            } else {
                reportFailure(outcome);
            }
        } catch (error) {
            toast.error(t(transKeys.editor.publish.github.failed), { description: friendlyError(error) });
        } finally {
            setBusy(null);
        }
    };

    return (
        <div className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2 text-foreground-primary">
                <Icons.GitHubLogo className="h-4 w-4" />
                <span>{t(transKeys.editor.publish.github.title)}</span>
            </div>

            {installation.isLoading ? (
                <p className="text-small text-foreground-tertiary">{t(transKeys.editor.publish.github.checking)}</p>
            ) : !isConnected ? (
                <>
                    <p className="text-small text-foreground-secondary">{t(transKeys.editor.publish.github.connectHint)}</p>
                    <div className="flex items-center gap-2">
                        <Button size="sm" onClick={() => void connect()} disabled={installUrl.isPending}>
                            {t(transKeys.editor.publish.github.connect)}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => void installation.refetch()}>
                            {t(transKeys.editor.publish.github.checkAgain)}
                        </Button>
                    </div>
                </>
            ) : link.data ? (
                <>
                    <a
                        href={link.data.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-small text-foreground-primary underline-offset-2 hover:underline"
                    >
                        {link.data.owner}/{link.data.repo} · {link.data.branch}
                    </a>
                    {link.data.lastPushedSha && (
                        <p className="text-mini text-foreground-tertiary">
                            {t(transKeys.editor.publish.github.lastPushed, { sha: link.data.lastPushedSha.slice(0, 7) })}
                        </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" onClick={() => void push()} disabled={busy !== null}>
                            <Icons.Upload className="mr-2 h-4 w-4" />
                            {busy === 'push' ? t(transKeys.editor.publish.github.pushing) : t(transKeys.editor.publish.github.push)}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void pull()} disabled={busy !== null}>
                            <Icons.Download className="mr-2 h-4 w-4" />
                            {busy === 'pull' ? t(transKeys.editor.publish.github.pulling) : t(transKeys.editor.publish.github.pull)}
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void unlink()}
                            disabled={busy !== null || unlinkRepo.isPending}
                        >
                            {t(transKeys.editor.publish.github.unlink)}
                        </Button>
                    </div>
                </>
            ) : (
                <>
                    <p className="text-small text-foreground-secondary">{t(transKeys.editor.publish.github.linkHint)}</p>
                    <Select value={selectedRepo} onValueChange={setSelectedRepo}>
                        <SelectTrigger
                            className="w-full"
                            aria-label={t(transKeys.editor.publish.github.chooseRepo)}
                        >
                            <SelectValue placeholder={t(transKeys.editor.publish.github.chooseRepo)} />
                        </SelectTrigger>
                        <SelectContent>
                            {(repos.data ?? []).map((repo) => (
                                <SelectItem key={repo.id} value={repo.full_name}>
                                    {repo.full_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" onClick={() => void linkSelected()} disabled={!selectedRepo || linkRepo.isPending}>
                            {t(transKeys.editor.publish.github.link)}
                        </Button>
                        <a
                            href={NEW_REPO_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-small text-foreground-secondary underline-offset-2 hover:underline"
                        >
                            {t(transKeys.editor.publish.github.newRepo)}
                        </a>
                        <Button size="sm" variant="ghost" onClick={() => void repos.refetch()}>
                            {t(transKeys.editor.publish.github.refresh)}
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
});
