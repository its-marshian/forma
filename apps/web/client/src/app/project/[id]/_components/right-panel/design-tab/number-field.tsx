'use client';

import { cn } from '@onlook/ui/utils';
import { useEffect, useRef, useState, type ReactNode } from 'react';

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * A compact Figma-style number field. Type and press Enter (or blur) to apply; arrow keys nudge
 * by 1 (Shift: 10); drag the label left/right to scrub.
 */
export function NumberField({
    label,
    value,
    suffix,
    min,
    max,
    disabled,
    title,
    onCommit,
}: {
    label: ReactNode;
    value: number | undefined;
    suffix?: string;
    min?: number;
    max?: number;
    disabled?: boolean;
    title?: string;
    onCommit: (value: number) => void;
}) {
    const [draft, setDraft] = useState<string>(value === undefined ? '' : String(round(value)));
    const [scrubbing, setScrubbing] = useState(false);
    const scrub = useRef<{ x: number; start: number; current: number } | null>(null);

    useEffect(() => {
        if (!scrubbing) setDraft(value === undefined ? '' : String(round(value)));
    }, [value, scrubbing]);

    const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));

    const commit = (raw: string) => {
        const n = parseFloat(raw);
        if (Number.isNaN(n)) {
            setDraft(value === undefined ? '' : String(round(value)));
            return;
        }
        const next = clamp(round(n));
        setDraft(String(next));
        if (next !== value) onCommit(next);
    };

    return (
        <label
            title={title}
            className={cn(
                'group flex h-7 min-w-0 items-center gap-1.5 rounded-md border border-transparent bg-background-tertiary/60 px-2 transition-colors focus-within:border-straw-400/60 hover:border-border',
                disabled && 'pointer-events-none opacity-50',
            )}
        >
            <span
                className={cn(
                    'shrink-0 text-micro text-foreground-tertiary select-none',
                    !disabled && 'cursor-ew-resize',
                )}
                onPointerDown={(e) => {
                    if (disabled || value === undefined) return;
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    scrub.current = { x: e.clientX, start: value, current: value };
                    setScrubbing(true);
                }}
                onPointerMove={(e) => {
                    if (!scrub.current) return;
                    const step = e.shiftKey ? 10 : 1;
                    const next = clamp(Math.round(scrub.current.start + ((e.clientX - scrub.current.x) / 2) * step));
                    scrub.current.current = next;
                    setDraft(String(next));
                }}
                onPointerUp={() => {
                    const s = scrub.current;
                    scrub.current = null;
                    setScrubbing(false);
                    if (s && s.current !== value) onCommit(s.current);
                }}
            >
                {label}
            </span>
            <input
                value={draft}
                disabled={disabled}
                inputMode="decimal"
                onChange={(e) => setDraft(e.target.value)}
                onBlur={(e) => commit(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        commit(e.currentTarget.value);
                        e.currentTarget.blur();
                    } else if (e.key === 'Escape') {
                        setDraft(value === undefined ? '' : String(round(value)));
                        e.currentTarget.blur();
                    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const base = parseFloat(draft);
                        if (Number.isNaN(base)) return;
                        const step = (e.shiftKey ? 10 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
                        commit(String(base + step));
                    }
                }}
                className="h-full w-full min-w-0 bg-transparent text-mini text-foreground-primary tabular-nums outline-none"
            />
            {suffix && <span className="shrink-0 text-micro text-foreground-tertiary">{suffix}</span>}
        </label>
    );
}
