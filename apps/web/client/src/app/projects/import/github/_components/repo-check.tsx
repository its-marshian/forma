import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import type { GitHubRepository } from '@onlook/github';
import { Icons } from '@onlook/ui/icons';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

/**
 * What Lathe will open the selected repository as (website or mobile app), or why it can't.
 * Reports whether importing can go ahead.
 */
export const RepoCheck = ({
    repo,
    onReadyChange,
}: {
    repo: GitHubRepository;
    onReadyChange: (ready: boolean) => void;
}) => {
    const t = useTranslations();
    const check = api.github.inspectRepo.useQuery(
        { owner: repo.owner.login, repo: repo.name },
        { retry: false, refetchOnWindowFocus: false },
    );
    const detection = check.data?.detection;
    const ready = detection?.supported === true;

    useEffect(() => {
        onReadyChange(ready);
    }, [ready, onReadyChange]);

    if (check.isLoading) {
        return (
            <p className="flex items-center gap-2 text-sm text-foreground-secondary">
                <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
                {t(transKeys.projects.import.check.checking)}
            </p>
        );
    }
    if (check.error || !detection) {
        return <p className="text-sm text-amber-400">{t(transKeys.projects.import.check.failed)}</p>;
    }
    if (!detection.supported) {
        const reason = {
            'no-package': transKeys.projects.import.check.noPackage,
            'other-react': transKeys.projects.import.check.otherReact,
            'not-react': transKeys.projects.import.check.notReact,
        }[detection.reason];
        return <p className="text-sm text-amber-400">{t(reason)}</p>;
    }
    return (
        <div className="space-y-1 text-sm">
            <p className="flex items-center gap-2 text-foreground-positive">
                <Icons.CheckCircled className="h-4 w-4" />
                {t(detection.kind === 'expo' ? transKeys.projects.import.check.mobileApp : transKeys.projects.import.check.website)}
            </p>
            {!detection.hasTailwind && (
                <p className="text-foreground-secondary">{t(transKeys.projects.import.check.noTailwind)}</p>
            )}
        </div>
    );
};
