'use client';

import { transKeys } from '@/i18n/keys';
import { cn } from '@onlook/ui/utils';
import { useTranslations } from 'next-intl';
import { alignmentCell, type Edge } from './layout-helpers';

const EDGES: Edge[] = ['start', 'center', 'end'];

/** Figma-style 3×3 grid that sets where a flex container's children sit. */
export function AlignmentGrid({
    direction,
    justifyContent,
    alignItems,
    onSelect,
}: {
    direction: string | undefined;
    justifyContent: string | undefined;
    alignItems: string | undefined;
    onSelect: (h: Edge, v: Edge) => void;
}) {
    const t = useTranslations();
    const current = alignmentCell(direction, justifyContent, alignItems);

    return (
        <div
            role="group"
            aria-label={t(transKeys.editor.properties.alignment)}
            className="grid w-fit grid-cols-3 gap-0.5 rounded-md bg-background-tertiary/60 p-1"
        >
            {EDGES.map((v) =>
                EDGES.map((h) => {
                    const active = current?.h === h && current?.v === v;
                    return (
                        <button
                            key={`${v}-${h}`}
                            type="button"
                            aria-label={t(transKeys.editor.properties.alignCell, { h, v })}
                            aria-pressed={active}
                            title={t(transKeys.editor.properties.alignCell, { h, v })}
                            onClick={() => onSelect(h, v)}
                            className="group flex size-5 items-center justify-center rounded-sm outline-none hover:bg-background-hover focus-visible:ring-1 focus-visible:ring-ring"
                        >
                            <span
                                className={cn(
                                    'rounded-full transition-all',
                                    active
                                        ? 'h-2.5 w-1 bg-straw-400'
                                        : 'size-1 bg-foreground-tertiary/60 group-hover:bg-foreground-secondary',
                                )}
                            />
                        </button>
                    );
                }),
            )}
        </div>
    );
}
