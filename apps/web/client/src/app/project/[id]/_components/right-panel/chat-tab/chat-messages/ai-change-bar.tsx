import { useEditorEngine } from '@/components/store/editor';
import { trackJourney } from '@/utils/analytics/journey';
import { restoreCheckpoint } from '@/components/store/editor/git';
import { transKeys } from '@/i18n/keys';
import type { GitMessageCheckpoint } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { describeChangedFile } from './describe-changed-file';

const MAX_LABELS = 4;

/**
 * Under the latest AI reply: what it changed, in plain words, and one click to undo it (plan 2B
 * item 5). Undo returns the code to how it was just before the message was sent; the current code
 * is saved first, so "Bring it back" (or Versions) can return to it.
 */
export const AiChangeBar = observer(({ before, after }: { before: GitMessageCheckpoint; after?: GitMessageCheckpoint }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const [files, setFiles] = useState<string[] | null>(null);
    const [undone, setUndone] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!after) return;
        let cancelled = false;
        const git = editorEngine.branches.getBranchDataById(after.branchId ?? editorEngine.branches.activeBranch.id)
            ?.sandbox.gitManager;
        void git?.changedFiles(before.oid, after.oid).then((changed) => {
            if (!cancelled) setFiles(changed);
        });
        return () => {
            cancelled = true;
        };
    }, [editorEngine, before.oid, after]);

    const restore = async (checkpoint: GitMessageCheckpoint, nowUndone: boolean) => {
        setBusy(true);
        const result = await restoreCheckpoint(checkpoint, editorEngine, { silent: true });
        setBusy(false);
        if (!result.success) {
            toast.error(t(transKeys.editor.aiChange.failed));
            return;
        }
        setUndone(nowUndone);
        if (nowUndone) trackJourney('ai_change_undone');
        toast.success(t(nowUndone ? transKeys.editor.aiChange.undoneToast : transKeys.editor.aiChange.redoneToast));
        // Pages the change added or removed get (or lose) their screens.
        void editorEngine.pages.scanPages();
    };

    const labels: string[] = [];
    let others = 0;
    for (const file of files ?? []) {
        const label = describeChangedFile(file);
        if (!label) {
            others++;
            continue;
        }
        const text =
            label.kind === 'page'
                ? label.path === '/'
                    ? t(transKeys.editor.aiChange.homePage)
                    : t(transKeys.editor.aiChange.page, { path: label.path })
                : t(transKeys.editor.aiChange[label.kind]);
        if (!labels.includes(text)) labels.push(text);
    }
    const shown = labels.slice(0, MAX_LABELS);
    others += labels.length - shown.length;

    return (
        <div className="mx-4 mb-2 flex flex-col gap-2 rounded-lg border border-border bg-background-secondary px-3 py-2">
            {files && files.length > 0 && (
                <p className="text-mini text-foreground-secondary">
                    <span className="font-medium text-foreground-primary">{t(transKeys.editor.aiChange.changed)}</span>{' '}
                    {[...shown, ...(others > 0 ? [t(transKeys.editor.aiChange.otherFiles, { count: String(others) })] : [])].join(', ')}
                </p>
            )}
            {files && files.length === 0 && (
                <p className="text-mini text-foreground-tertiary">{t(transKeys.editor.aiChange.nothingChanged)}</p>
            )}
            <div className="flex items-center gap-2">
                {undone ? (
                    <>
                        <span className="text-mini text-foreground-tertiary">{t(transKeys.editor.aiChange.undone)}</span>
                        {after && (
                            <button
                                type="button"
                                disabled={busy}
                                onClick={() => void restore(after, false)}
                                className="ml-auto text-mini font-medium text-straw-400 hover:underline disabled:opacity-50"
                            >
                                {t(transKeys.editor.aiChange.redo)}
                            </button>
                        )}
                    </>
                ) : (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => void restore(before, true)}
                        className="flex h-7 items-center gap-1.5 rounded-md border border-border px-2.5 text-mini font-medium text-foreground-primary hover:bg-background-active disabled:opacity-50"
                    >
                        {busy ? <Icons.LoadingSpinner className="h-3.5 w-3.5 animate-spin" /> : <Icons.Reset className="h-3.5 w-3.5" />}
                        {t(transKeys.editor.aiChange.undo)}
                    </button>
                )}
            </div>
        </div>
    );
});
