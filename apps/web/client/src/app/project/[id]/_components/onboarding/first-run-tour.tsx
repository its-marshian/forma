import { transKeys } from '@/i18n/keys';
import { isPublishingEnabled } from '@/utils/features';
import { trackJourney } from '@/utils/analytics/journey';
import { Button } from '@onlook/ui/button';
import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useState } from 'react';
import { hasSeen, markSeen } from './seen';

export const TOUR_ID = 'tour';
/** Elements the tour points at carry `data-tour="<target>"`. */
export type TourTarget = 'chat' | 'side-panel' | 'publish';

type StepId = 'site' | 'chat' | 'panel' | 'publish' | 'export';
const STEPS: { id: StepId; target: TourTarget | null }[] = [
    { id: 'site', target: null },
    { id: 'chat', target: 'chat' },
    { id: 'panel', target: 'side-panel' },
    // The same top-right button: it publishes, or (V1, design only) exports the code.
    { id: isPublishingEnabled() ? 'publish' : 'export', target: 'publish' },
];

const CARD_WIDTH = 300;
const GAP = 12;
const MARGIN = 16;

interface Box {
    top: number;
    left: number;
    width: number;
    height: number;
}

function findTarget(target: TourTarget | null): Box | null {
    if (!target) return null;
    const element = document.querySelector(`[data-tour="${target}"]`);
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return rect.width && rect.height ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : null;
}

/** Beside the target on whichever side has room; below it for things in the top bar. */
function placeCard(box: Box | null): { top: number; left: number } {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (!box) return { top: height / 2 - 80, left: width / 2 - CARD_WIDTH / 2 };
    const clampLeft = (left: number) => Math.min(Math.max(left, MARGIN), width - CARD_WIDTH - MARGIN);
    const clampTop = (top: number) => Math.min(Math.max(top, MARGIN), height - 200);
    if (box.height < 80) return { top: box.top + box.height + GAP, left: clampLeft(box.left + box.width - CARD_WIDTH) };
    if (box.left + box.width / 2 > width / 2) return { top: clampTop(box.top + 80), left: clampLeft(box.left - CARD_WIDTH - GAP) };
    return { top: clampTop(box.top + 80), left: clampLeft(box.left + box.width + GAP) };
}

/**
 * A four-step first-run tour of the Simple workspace (plan 2B item 9). Shows once per browser,
 * after the project has opened; "Show me around" brings it back.
 */
export function FirstRunTour({ ready }: { ready: boolean }) {
    const t = useTranslations();
    const [index, setIndex] = useState<number | null>(null);
    const [box, setBox] = useState<Box | null>(null);

    // Wait a moment after opening, so the screens are in place first.
    useEffect(() => {
        if (!ready || hasSeen(TOUR_ID)) return;
        const timer = setTimeout(() => setIndex(0), 1500);
        return () => clearTimeout(timer);
    }, [ready]);

    // Let the help menu restart it.
    useEffect(() => {
        const restart = () => setIndex(0);
        window.addEventListener('lathe:tour', restart);
        return () => window.removeEventListener('lathe:tour', restart);
    }, []);

    const step = index === null ? null : STEPS[index];

    useLayoutEffect(() => {
        if (!step) return;
        setBox(findTarget(step.target));
        const onResize = () => setBox(findTarget(step.target));
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, [step]);

    if (!step || index === null) return null;

    const finish = (skipped: boolean) => {
        trackJourney(skipped ? 'tour_skipped' : 'tour_finished', { step: index + 1 });
        markSeen(TOUR_ID);
        setIndex(null);
    };
    const isLast = index === STEPS.length - 1;
    const card = placeCard(box);

    return (
        <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-labelledby="lathe-tour-title">
            {box ? (
                // Dim everything but the target.
                <div
                    className="pointer-events-none absolute rounded-lg ring-2 ring-straw-400 transition-all duration-200"
                    style={{
                        top: box.top - 4,
                        left: box.left - 4,
                        width: box.width + 8,
                        height: box.height + 8,
                        boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
                    }}
                />
            ) : (
                <div className="absolute inset-0 bg-black/55" />
            )}
            <div
                className="absolute flex flex-col gap-2 rounded-xl border border-border bg-background-primary p-4 shadow-xl"
                style={{ top: card.top, left: card.left, width: CARD_WIDTH }}
            >
                <span className="text-micro text-foreground-tertiary">
                    {t(transKeys.editor.tour.progress, { current: String(index + 1), total: String(STEPS.length) })}
                </span>
                <p id="lathe-tour-title" className="text-regular font-medium text-foreground-primary">
                    {t(transKeys.editor.tour.steps[step.id].title)}
                </p>
                <p className="text-small text-foreground-secondary">{t(transKeys.editor.tour.steps[step.id].body)}</p>
                <div className="mt-1 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => finish(true)}
                        className="text-mini text-foreground-tertiary hover:text-foreground-primary"
                    >
                        {t(transKeys.editor.tour.skip)}
                    </button>
                    <div className="flex gap-2">
                        {index > 0 && (
                            <Button size="sm" variant="ghost" onClick={() => setIndex(index - 1)}>
                                {t(transKeys.editor.tour.back)}
                            </Button>
                        )}
                        <Button size="sm" autoFocus onClick={() => (isLast ? finish(false) : setIndex(index + 1))}>
                            {isLast ? t(transKeys.editor.tour.done) : t(transKeys.editor.tour.next)}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/** Starts the tour again (used by the help menu). */
export function restartTour(): void {
    window.dispatchEvent(new Event('lathe:tour'));
}
