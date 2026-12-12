import { useEditorEngine } from "@/components/store/editor";
import { trackJourney } from '@/utils/analytics/journey';
import {
  BACKUP_COMMIT_MESSAGE,
  restoreCheckpoint,
} from "@/components/store/editor/git";
import { transKeys } from "@/i18n/keys";
import type { GitCommit } from "@onlook/git";
import { MessageCheckpointType } from "@onlook/models";
import { Icons } from "@onlook/ui/icons";
import { toast } from "@onlook/ui/sonner";
import { timeAgo } from "@onlook/utility";
import { observer } from "mobx-react-lite";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const DAY_MS = 24 * 60 * 60 * 1000;
/** The message git gets when a new site is first saved. */
const INITIAL_COMMIT_MESSAGE = "Initial commit";

/**
 * Simple mode's History tab (plan 2B item 5): every saved version of the site in plain words, with
 * one click to go back. Built on the same git checkpoints as Advanced's Versions, without the
 * words "commit" or "branch". Going back saves the current version first, so nothing is lost.
 */
export const HistoryPanel = observer(() => {
  const t = useTranslations();
  const editorEngine = useEditorEngine();
  const branchData = editorEngine.branches.activeBranchData;
  const git = branchData?.sandbox.gitManager;
  const commits = git?.commits ?? null;
  const [restoring, setRestoring] = useState<string | null>(null);

  useEffect(() => {
    void git?.listCommits();
  }, [git]);

  const describe = (commit: GitCommit): string => {
    const message = (commit.displayName ?? commit.message ?? "").trim();
    if (message === BACKUP_COMMIT_MESSAGE)
      return t(transKeys.editor.history.savedBeforeGoingBack);
    if (message === INITIAL_COMMIT_MESSAGE)
      return t(transKeys.editor.history.first);
    if (message.startsWith("Before: ")) {
      return t(transKeys.editor.history.before, {
        request: message.slice("Before: ".length),
      });
    }
    return message
      ? t(transKeys.editor.history.after, { request: message })
      : t(transKeys.editor.history.saved);
  };

  const goBack = async (commit: GitCommit) => {
    if (!branchData) return;
    setRestoring(commit.oid);
    const result = await restoreCheckpoint(
      {
        type: MessageCheckpointType.GIT,
        oid: commit.oid,
        branchId: branchData.branch.id,
        createdAt: new Date(commit.timestamp * 1000),
      },
      editorEngine,
      { silent: true },
    );
    setRestoring(null);
    if (result.success) {
      toast.success(t(transKeys.editor.history.restored));
      trackJourney('version_restored');
      void editorEngine.pages.scanPages();
    } else {
      toast.error(t(transKeys.editor.history.failed));
    }
  };

  if (!commits) {
    return (
      <div className="flex h-full items-center justify-center text-foreground-tertiary">
        <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
      </div>
    );
  }

  if (commits.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <Icons.CounterClockwiseClock className="h-5 w-5 text-foreground-tertiary" />
        <p className="text-small font-medium text-foreground-primary">
          {t(transKeys.editor.history.emptyTitle)}
        </p>
        <p className="text-mini text-foreground-tertiary">
          {t(transKeys.editor.history.emptyDescription)}
        </p>
      </div>
    );
  }

  const now = Date.now();
  const groups = [
    {
      title: t(transKeys.editor.history.today),
      items: commits.filter((c) => now - c.timestamp * 1000 < DAY_MS),
    },
    {
      title: t(transKeys.editor.history.earlier),
      items: commits.filter((c) => now - c.timestamp * 1000 >= DAY_MS),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="h-full overflow-y-auto pb-6">
      <p className="px-3 pt-3 text-mini text-foreground-tertiary">
        {t(transKeys.editor.history.description)}
      </p>
      {groups.map((group) => (
        <div key={group.title} className="px-2 pt-3">
          <h4 className="px-1 pb-1 text-micro font-semibold uppercase tracking-wide text-foreground-tertiary">
            {group.title}
          </h4>
          {group.items.map((commit) => (
            <div
              key={commit.oid}
              className="group flex items-start gap-2 rounded-md px-1.5 py-2 hover:bg-background-active/60"
            >
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-mini text-foreground-primary">
                  {describe(commit)}
                </p>
                <p className="text-micro text-foreground-tertiary">
                  {commits[0]?.oid === commit.oid
                    ? t(transKeys.editor.history.latest)
                    : t(transKeys.editor.history.ago, {
                        time: timeAgo(new Date(commit.timestamp * 1000)),
                      })}
                </p>
              </div>
              {commits[0]?.oid !== commit.oid && (
                <button
                  type="button"
                  disabled={restoring !== null}
                  onClick={() => void goBack(commit)}
                  className="shrink-0 rounded-md border border-border px-2 py-1 text-micro font-medium text-foreground-secondary opacity-0 transition-opacity hover:text-foreground-primary group-hover:opacity-100 focus:opacity-100 disabled:opacity-50"
                >
                  {restoring === commit.oid ? (
                    <Icons.LoadingSpinner className="h-3 w-3 animate-spin" />
                  ) : (
                    t(transKeys.editor.history.goBack)
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
});
