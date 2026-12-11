import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { MAX_IMPROVEMENTS, ProposeImprovementsTool, type Improvement } from '@onlook/ai';
import { Button } from '@onlook/ui/button';
import { Checkbox } from '@onlook/ui/checkbox';
import { toast } from '@onlook/ui/sonner';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { z } from 'zod';
import { applyImprovements } from './actions';

type Proposal = z.infer<typeof ProposeImprovementsTool.parameters>;

const IMPACT_STYLE: Record<Improvement['impact'], string> = {
    high: 'bg-red-500/15 text-red-400',
    medium: 'bg-amber-400/15 text-amber-400',
    low: 'bg-background-tertiary text-foreground-secondary',
};

/** The design review's checklist: pick improvements, then apply them as one AI edit. */
export const ImprovementsCard = observer(({ input }: { input: unknown }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const parsed = ProposeImprovementsTool.parameters.safeParse(input);
    const proposal: Proposal | null = parsed.success ? parsed.data : null;
    const items = proposal?.improvements.slice(0, MAX_IMPROVEMENTS) ?? [];
    // High-impact items start ticked; nothing is applied until the person says so.
    const [selected, setSelected] = useState<Set<number>>(
        () => new Set(items.flatMap((item, index) => (item.impact === 'high' ? [index] : []))),
    );
    const [applied, setApplied] = useState<Set<number>>(() => new Set());

    if (!proposal) return null;
    const busy = editorEngine.chat.isStreaming;

    const apply = (indexes: number[]) => {
        const chosen = indexes.filter((index) => !applied.has(index));
        if (!chosen.length) return;
        applyImprovements(editorEngine, chosen.map((index) => items[index]!))
            .then(() => {
                setApplied((prev) => new Set([...prev, ...chosen]));
                setSelected(new Set());
            })
            .catch((error: unknown) => {
                console.error('Could not apply improvements', error);
                toast.error(t(transKeys.editor.designReview.failed));
            });
    };

    const toggle = (index: number) =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(index)) next.delete(index);
            else next.add(index);
            return next;
        });

    const pending = [...selected].filter((index) => !applied.has(index));

    return (
        <div className="my-2 rounded-lg border border-border bg-background-secondary/60">
            <div className="border-b border-border px-3 py-2.5">
                <p className="text-small font-medium text-foreground-primary">{t(transKeys.editor.designReview.title)}</p>
                <p className="mt-1 text-mini text-foreground-secondary">{proposal.summary}</p>
            </div>
            <ul className="divide-y divide-border">
                {items.map((item, index) => {
                    const done = applied.has(index);
                    return (
                        <li key={index} className={cn('flex gap-2.5 px-3 py-2.5', done && 'opacity-60')}>
                            <Checkbox
                                className="mt-0.5"
                                checked={done || selected.has(index)}
                                disabled={done || busy}
                                onCheckedChange={() => toggle(index)}
                                aria-label={item.title}
                            />
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-small text-foreground-primary">{item.title}</span>
                                    <span className={cn('rounded px-1.5 py-0.5 text-micro', IMPACT_STYLE[item.impact])}>
                                        {t(transKeys.editor.designReview.impact[item.impact])}
                                    </span>
                                    <span className="text-micro text-foreground-tertiary">
                                        {t(transKeys.editor.designReview.category[item.category])} · {item.page} · {item.area}
                                    </span>
                                </div>
                                <p className="mt-1 text-mini text-foreground-secondary">{item.problem}</p>
                                <p className="mt-0.5 text-mini text-foreground-primary">{item.change}</p>
                            </div>
                            {done ? (
                                <span className="text-micro text-foreground-positive">{t(transKeys.editor.designReview.applied)}</span>
                            ) : (
                                <Button variant="ghost" size="sm" className="h-6 px-2 text-mini" disabled={busy} onClick={() => apply([index])}>
                                    {t(transKeys.editor.designReview.applyOne)}
                                </Button>
                            )}
                        </li>
                    );
                })}
            </ul>
            <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-mini"
                    disabled={busy}
                    onClick={() => setSelected(new Set(items.map((_, index) => index).filter((index) => !applied.has(index))))}
                >
                    {t(transKeys.editor.designReview.selectAll)}
                </Button>
                <Button size="sm" className="h-7 text-mini" disabled={busy || !pending.length} onClick={() => apply(pending)}>
                    {t(transKeys.editor.designReview.applySelected, { count: String(pending.length) })}
                </Button>
            </div>
        </div>
    );
});
