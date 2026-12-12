import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { toSiteName } from '@/utils/site-name';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const CHECK_DELAY_MS = 400;

/**
 * Simple mode's first publish (plan 2B item 8): the site's address, made from the project name
 * and editable, then one click to put it online.
 */
export function SiteAddress({
    projectId,
    isPublishing,
    onPublish,
}: {
    projectId: string;
    isPublishing: boolean;
    onPublish: (name: string) => void;
}) {
    const t = useTranslations();
    const { data: suggestion, isLoading } = api.domain.preview.suggestName.useQuery({ projectId });
    const [name, setName] = useState('');
    const [debounced, setDebounced] = useState('');

    useEffect(() => {
        if (suggestion?.name && !name) {
            setName(suggestion.name);
            setDebounced(suggestion.name);
        }
        // Only fill in the suggestion once; afterwards the field is the person's.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [suggestion?.name]);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(name), CHECK_DELAY_MS);
        return () => clearTimeout(timer);
    }, [name]);

    const { data: check, isFetching: isChecking } = api.domain.preview.checkName.useQuery(
        { projectId, name: debounced },
        { enabled: !!debounced && !!suggestion?.hostingDomain },
    );

    if (isLoading) {
        return (
            <div className="flex justify-center py-2">
                <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
            </div>
        );
    }

    if (!suggestion?.hostingDomain) {
        return <p className="text-small text-foreground-secondary">{t(transKeys.editor.publish.notSetUp)}</p>;
    }

    const upToDate = debounced === name && !isChecking && check?.name === toSiteName(name);
    const problem = upToDate ? check?.problem : null;
    const canPublish = upToDate && !problem && !isPublishing;

    return (
        <div className="flex w-full flex-col gap-2">
            <label className="flex h-9 items-center overflow-hidden rounded-md border border-border bg-background-secondary focus-within:border-foreground-tertiary">
                <input
                    value={name}
                    onChange={(e) => setName(e.target.value.toLowerCase())}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && canPublish && check) onPublish(check.name);
                    }}
                    aria-label={t(transKeys.editor.publish.address)}
                    spellCheck={false}
                    className="min-w-0 flex-1 bg-transparent pl-2.5 text-small text-foreground-primary outline-none"
                />
                <span className="shrink-0 pr-2.5 text-small text-foreground-tertiary">.{suggestion.hostingDomain}</span>
            </label>
            <p className={problem ? 'text-mini text-amber-400' : 'text-mini text-foreground-tertiary'}>
                {problem
                    ? t(transKeys.editor.publish.nameProblems[problem])
                    : upToDate && check
                      ? t(transKeys.editor.publish.nameFree, { address: `${check.name}.${suggestion.hostingDomain}` })
                      : t(transKeys.editor.publish.nameChecking)}
            </p>
            <Button
                disabled={!canPublish}
                onClick={() => check && onPublish(check.name)}
                className="w-full rounded-md p-3"
            >
                {isPublishing && <Icons.LoadingSpinner className="mr-2 h-4 w-4 animate-spin" />}
                {t(transKeys.editor.publish.publish)}
            </Button>
        </div>
    );
}
