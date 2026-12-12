import { transKeys } from '@/i18n/keys';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

/** After this long, say it is slow and offer a reload instead of spinning on forever. */
const SLOW_AFTER_MS = 45_000;

export type StartupStep = 'connect' | 'files' | 'open';
const STEPS: StartupStep[] = ['connect', 'files', 'open'];

/**
 * What a screen shows while the site starts (plan 2B item 6): the real steps, each ticked as it
 * finishes, instead of rotating "Starting up your project…" messages.
 */
export function StartupProgress({
    current,
    hasTimedOut,
    onReload,
}: {
    /** The step still running; the ones before it are done. */
    current: StartupStep;
    hasTimedOut: boolean;
    onReload: () => void;
}) {
    const t = useTranslations();
    const [isSlow, setIsSlow] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
        return () => clearTimeout(timer);
    }, []);

    const currentIndex = STEPS.indexOf(current);

    return (
        <div className="flex w-full max-w-64 flex-col gap-3">
            <ol className="flex flex-col gap-2">
                {STEPS.map((step, index) => {
                    const done = index < currentIndex;
                    const active = index === currentIndex;
                    return (
                        <li
                            key={step}
                            className={cn(
                                'flex items-center gap-2.5 text-sm',
                                done && 'text-foreground-secondary',
                                active && 'text-foreground-primary',
                                !done && !active && 'text-foreground-tertiary',
                            )}
                        >
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                                {done ? (
                                    <Icons.Check className="h-4 w-4 text-straw-400" />
                                ) : active ? (
                                    <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
                                ) : (
                                    <span className="h-1.5 w-1.5 rounded-full bg-foreground-tertiary" />
                                )}
                            </span>
                            {t(transKeys.editor.startup.steps[step])}
                        </li>
                    );
                })}
            </ol>
            {(isSlow || hasTimedOut) && (
                <div className="flex flex-col gap-2 border-t border-border pt-3">
                    <p className="text-xs text-foreground-tertiary">{t(transKeys.editor.startup.slow)}</p>
                    <button
                        type="button"
                        onClick={onReload}
                        className="self-start rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground-primary hover:bg-background-active"
                    >
                        {t(transKeys.editor.startup.reload)}
                    </button>
                </div>
            )}
        </div>
    );
}
