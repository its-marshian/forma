import { transKeys } from '@/i18n/keys';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { hasSeen, markSeen } from './seen';

export type TipId = 'edit' | 'aiChange';

/**
 * A short hint shown when a feature is first used, until it is closed. Only closing counts as seen,
 * because the panel holding it may be hidden behind another tab.
 */
export function FirstTimeTip({ id, className }: { id: TipId; className?: string }) {
    const t = useTranslations();
    const [show, setShow] = useState(false);

    useEffect(() => {
        setShow(!hasSeen(`tip:${id}`));
    }, [id]);

    if (!show) return null;
    return (
        <div
            className={cn(
                'flex items-start gap-2 rounded-lg border border-straw-400/30 bg-straw-400/10 px-3 py-2 text-mini text-foreground-primary',
                className,
            )}
        >
            <Icons.Lightbulb className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-straw-400" />
            <span className="flex-1">{t(transKeys.editor.tips[id])}</span>
            <button
                type="button"
                aria-label={t(transKeys.editor.tour.close)}
                onClick={() => {
                    markSeen(`tip:${id}`);
                    setShow(false);
                }}
                className="text-foreground-tertiary hover:text-foreground-primary"
            >
                <Icons.CrossS className="h-3.5 w-3.5" />
            </button>
        </div>
    );
}
