import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import type { GitHubRepository } from '@onlook/github';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

/**
 * What Lathe will open the selected repository as (website or mobile app), or why it can't. In a
 * monorepo with several apps, lets the user pick one. Reports the chosen app's folder ('' for the
 * top of the repository), or null while nothing can be imported.
 */
export const RepoCheck = ({
    repo,
    onAppChange,
}: {
    repo: GitHubRepository;
    onAppChange: (appPath: string | null) => void;
}) => {
    const t = useTranslations();
    const check = api.github.inspectRepo.useQuery(
        { owner: repo.owner.login, repo: repo.name },
        { retry: false, refetchOnWindowFocus: false },
    );
    const apps = check.data?.apps ?? [];
    const [picked, setPicked] = useState<string | null>(null);
    const app = apps.find((candidate) => candidate.path === picked) ?? apps[0];

    useEffect(() => {
        onAppChange(app ? app.path : null);
    }, [app, onAppChange]);

    if (check.isLoading) {
        return (
            <p className="flex items-center gap-2 text-sm text-foreground-secondary">
                <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
                {t(transKeys.projects.import.check.checking)}
            </p>
        );
    }
    const detection = check.data?.detection;
    if (check.error || !detection) {
        return <p className="text-sm text-amber-400">{t(transKeys.projects.import.check.failed)}</p>;
    }
    if (!app) {
        const reason = detection.supported
            ? transKeys.projects.import.check.noApp
            : {
                  'no-package': transKeys.projects.import.check.noApp,
                  'other-react': transKeys.projects.import.check.otherReact,
                  'not-react': transKeys.projects.import.check.notReact,
              }[detection.reason];
        return <p className="text-sm text-amber-400">{t(reason)}</p>;
    }
    const kindLabel = (kind: typeof app.kind) =>
        t(kind === 'expo' ? transKeys.projects.import.check.kindMobile : transKeys.projects.import.check.kindWebsite);

    return (
        <div className="space-y-2 text-sm">
            {apps.length > 1 && (
                <div className="space-y-1.5">
                    <p className="text-foreground-secondary">{t(transKeys.projects.import.check.pickApp)}</p>
                    <div role="radiogroup" className="flex flex-col gap-1">
                        {apps.map((candidate) => {
                            const active = candidate.path === app.path;
                            return (
                                <button
                                    key={candidate.path}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => setPicked(candidate.path)}
                                    className={cn(
                                        'flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-left transition-colors',
                                        active
                                            ? 'border-foreground-primary bg-background-secondary'
                                            : 'border-border hover:bg-background-secondary/60',
                                    )}
                                >
                                    <span className="font-mono text-xs">{candidate.path || '/'}</span>
                                    <span className="text-xs text-foreground-secondary">{kindLabel(candidate.kind)}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
            <p className="flex items-center gap-2 text-foreground-positive">
                <Icons.CheckCircled className="h-4 w-4" />
                {t(app.kind === 'expo' ? transKeys.projects.import.check.mobileApp : transKeys.projects.import.check.website)}
            </p>
            {app.path && (
                <p className="text-foreground-secondary">
                    {t(transKeys.projects.import.check.inFolder, { folder: app.path })}
                </p>
            )}
            {!app.hasTailwind && (
                <p className="text-foreground-secondary">{t(transKeys.projects.import.check.noTailwind)}</p>
            )}
        </div>
    );
};
