'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

const PROMPT = 'Make the heading warmer and add our opening hours';

/** 0 = typing the request, 1 = AI working, 2 = change applied. */
type Phase = 0 | 1 | 2;

/** Loops the click-to-ask demo: type a request, show the AI working, apply the change. */
function useDemoLoop(): { phase: Phase; typed: number } {
    const reduceMotion = useReducedMotion();
    const [phase, setPhase] = useState<Phase>(0);
    const [typed, setTyped] = useState(0);

    useEffect(() => {
        if (reduceMotion) {
            setPhase(2);
            setTyped(PROMPT.length);
            return;
        }
        let cancelled = false;
        const timers: ReturnType<typeof setTimeout>[] = [];
        const run = () => {
            if (cancelled) return;
            setPhase(0);
            setTyped(0);
            for (let i = 1; i <= PROMPT.length; i++) {
                timers.push(setTimeout(() => setTyped(i), 600 + i * 38));
            }
            const typedAt = 600 + PROMPT.length * 38;
            timers.push(setTimeout(() => setPhase(1), typedAt + 400));
            timers.push(setTimeout(() => setPhase(2), typedAt + 2600));
            timers.push(setTimeout(run, typedAt + 7600));
        };
        run();
        return () => {
            cancelled = true;
            timers.forEach(clearTimeout);
        };
    }, [reduceMotion]);

    return { phase, typed };
}

/**
 * The hero's picture of the editor, drawn in markup so it stays sharp and on-brand: neutral
 * graphite chrome, a straw selection with mono readouts, and the temper band as the "AI is
 * working" moment (design.md §3, §6). It plays the click-to-ask flow on a loop.
 */
export function ProductShot() {
    const { phase, typed } = useDemoLoop();
    const applied = phase === 2;

    return (
        <div className="relative w-full overflow-hidden rounded-xl border border-border bg-background-primary text-left shadow-2xl ring-1 ring-black/40">
            {/* Top bar */}
            <div className="flex h-10 items-center justify-between border-b border-border px-3">
                <div className="flex items-center gap-2 text-mini text-foreground-tertiary">
                    <span className="h-3 w-3 rounded-[3px] bg-temper" aria-hidden="true" />
                    <span className="font-mono">harbour-coffee</span>
                    <span className="text-foreground-quadranary">/</span>
                    <span className="font-mono text-foreground-secondary">Home</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="mr-1 hidden -space-x-1.5 sm:flex" aria-hidden="true">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-background-primary bg-temper-blue text-[9px] font-medium text-white">
                            M
                        </span>
                        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-background-primary bg-straw-600 text-[9px] font-medium text-straw-950">
                            J
                        </span>
                    </div>
                    <span className="hidden rounded-md border border-border px-2 py-1 font-mono text-mini text-foreground-tertiary sm:inline">
                        1440 × 900
                    </span>
                    <span className="rounded-md bg-primary px-2.5 py-1 text-mini font-medium text-primary-foreground">
                        Publish
                    </span>
                </div>
            </div>

            <div className="flex h-[22rem] sm:h-[27rem]">
                {/* Layers */}
                <div className="hidden w-40 flex-shrink-0 flex-col gap-0.5 border-r border-border p-2 text-mini md:flex">
                    <div className="px-2 pb-1.5 pt-1 text-foreground-quadranary">Layers</div>
                    {(
                        [
                            ['nav', false, 0],
                            ['section · hero', false, 0],
                            ['h1', true, 1],
                            ['p', false, 1],
                            ['div · hours', false, 1],
                            ['button', false, 1],
                            ['section · menu', false, 0],
                            ['footer', false, 0],
                        ] as const
                    ).map(([name, selected, depth]) => {
                        const hidden = name === 'div · hours' && !applied;
                        return (
                            <motion.div
                                key={name}
                                initial={false}
                                animate={{ opacity: hidden ? 0 : 1, height: hidden ? 0 : 'auto' }}
                                className={
                                    selected
                                        ? 'overflow-hidden rounded-sm border-l-2 border-straw-400 bg-straw-400/15 py-1 text-foreground-primary'
                                        : 'overflow-hidden py-1 text-foreground-tertiary'
                                }
                                style={{ paddingLeft: `${8 + depth * 12}px` }}
                            >
                                <span className="font-mono">{name}</span>
                            </motion.div>
                        );
                    })}
                </div>

                {/* Canvas */}
                <div
                    className="relative flex-1 overflow-hidden bg-background p-4 sm:p-6"
                    style={{
                        backgroundImage: 'radial-gradient(circle, hsl(220 4% 22%) 1px, transparent 1px)',
                        backgroundSize: '16px 16px',
                    }}
                >
                    <div className="mb-1.5 font-mono text-micro text-foreground-quadranary">Desktop</div>
                    {/* The user's site: its own colours, not Lathe's */}
                    <div className="relative mx-auto w-full max-w-xl overflow-hidden rounded-sm bg-[#f4f0e8] pb-8 text-[#1d1b18] shadow-lg">
                        <div className="flex items-center justify-between px-5 py-3 text-[11px]">
                            <span className="font-semibold tracking-wide">HARBOUR</span>
                            <span className="hidden gap-4 opacity-70 sm:flex">
                                <span>Menu</span>
                                <span>Visit</span>
                                <span>About</span>
                            </span>
                        </div>
                        <div className="grid grid-cols-5 gap-4 px-5 pt-4 sm:pt-6">
                            <div className="col-span-5 sm:col-span-3">
                                <div className="relative">
                                    <span className="absolute -top-5 left-0 rounded-xs bg-straw-400 px-1 font-mono text-[10px] leading-4 text-primary-foreground">
                                        h1 · 296 × 72
                                    </span>
                                    <div className="pointer-events-none absolute -inset-1 border border-straw-400" aria-hidden="true">
                                        {['-left-1 -top-1', '-right-1 -top-1', '-left-1 -bottom-1', '-right-1 -bottom-1'].map((pos) => (
                                            <span key={pos} className={`absolute ${pos} h-1.5 w-1.5 border border-straw-500 bg-white`} />
                                        ))}
                                    </div>
                                    <AnimatePresence mode="wait" initial={false}>
                                        <motion.h3
                                            key={applied ? 'after' : 'before'}
                                            initial={{ opacity: 0, filter: 'blur(6px)' }}
                                            animate={{ opacity: 1, filter: 'blur(0px)' }}
                                            exit={{ opacity: 0, filter: 'blur(6px)' }}
                                            transition={{ duration: 0.35 }}
                                            className="font-serif text-[26px] leading-[1.05] sm:text-[30px]"
                                            style={{ color: applied ? '#7a3b1f' : '#1d1b18' }}
                                        >
                                            {applied ? (
                                                <>
                                                    Slow coffee,
                                                    <br />
                                                    warm welcome.
                                                </>
                                            ) : (
                                                <>
                                                    Slow coffee,
                                                    <br />
                                                    by the water.
                                                </>
                                            )}
                                        </motion.h3>
                                    </AnimatePresence>
                                </div>
                                <p className="mt-4 max-w-[16rem] text-[11px] leading-relaxed opacity-70">
                                    Small-batch roasts and fresh pastries on the harbour front.
                                </p>
                                <motion.div
                                    initial={false}
                                    animate={{ opacity: applied ? 1 : 0, height: applied ? 'auto' : 0, y: applied ? 0 : -4 }}
                                    transition={{ duration: 0.4, delay: applied ? 0.2 : 0 }}
                                    className="overflow-hidden"
                                >
                                    <div className="mt-3 inline-flex gap-3 rounded-sm border border-[#1d1b18]/15 px-2.5 py-1.5 text-[10px]">
                                        <span className="font-semibold">Open daily</span>
                                        <span className="opacity-70">7:00 – 17:00</span>
                                    </div>
                                </motion.div>
                                <span className="mt-4 inline-block rounded-full bg-[#1d1b18] px-3 py-1.5 text-[10px] text-[#f4f0e8]">
                                    See the menu
                                </span>
                            </div>
                            <div className="col-span-2 hidden aspect-[4/5] overflow-hidden rounded-sm bg-gradient-to-br from-[#c9b79c] to-[#8a6f52] sm:block">
                                <div className="flex h-full items-end p-2">
                                    <span className="h-10 w-10 rounded-full bg-[#f4f0e8]/25 blur-[1px]" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Collaborator cursor */}
                    <motion.div
                        className="pointer-events-none absolute hidden sm:block"
                        initial={{ left: '72%', top: '70%' }}
                        animate={{ left: ['72%', '64%', '70%', '72%'], top: ['70%', '58%', '48%', '70%'] }}
                        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                        aria-hidden="true"
                    >
                        <svg width="14" height="14" viewBox="0 0 14 14" className="drop-shadow">
                            <path d="M1 1l4.5 11 1.6-4.4L11.5 6z" fill="#2f55c8" stroke="white" strokeWidth="1" />
                        </svg>
                        <span className="ml-3 rounded-sm bg-temper-blue px-1.5 py-0.5 text-[10px] text-white">Maya</span>
                    </motion.div>

                    {/* Ask AI box under the selection */}
                    <div className="absolute bottom-4 left-1/2 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-background-secondary/95 shadow-xl backdrop-blur sm:bottom-6">
                        <div className="min-h-[2.75rem] px-3 py-2.5 text-small text-foreground-primary">
                            {PROMPT.slice(0, typed)}
                            {phase === 0 && (
                                <span className="ml-px inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-straw-400" />
                            )}
                        </div>
                        <div className="flex h-9 items-center gap-2 border-t border-border px-3">
                            <AnimatePresence mode="wait" initial={false}>
                                {phase === 0 && (
                                    <motion.span key="ask" {...statusMotion} className="text-mini text-foreground-tertiary">
                                        Ask AI about <span className="font-mono">h1</span>
                                    </motion.span>
                                )}
                                {phase === 1 && (
                                    <motion.span key="working" {...statusMotion} className="flex items-center gap-2">
                                        <motion.span
                                            className="h-1 w-10 rounded-full bg-temper bg-[length:200%_100%]"
                                            animate={{ backgroundPosition: ['0% 0%', '100% 0%', '0% 0%'] }}
                                            transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
                                        />
                                        <span className="text-mini text-foreground-secondary">Adding opening hours…</span>
                                    </motion.span>
                                )}
                                {phase === 2 && (
                                    <motion.span key="done" {...statusMotion} className="flex w-full items-center justify-between">
                                        <span className="flex items-center gap-1.5 text-mini text-foreground-positive">
                                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                            Done · 2 changes
                                        </span>
                                        <span className="rounded-sm border border-border px-1.5 py-0.5 text-mini text-foreground-secondary">
                                            Undo
                                        </span>
                                    </motion.span>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                {/* Properties */}
                <div className="hidden w-44 flex-shrink-0 flex-col gap-4 border-l border-border p-3 text-mini lg:flex">
                    <div>
                        <div className="mb-2 text-foreground-quadranary">Position</div>
                        <div className="grid grid-cols-2 gap-1.5 font-mono">
                            <Readout label="X" value="64" />
                            <Readout label="Y" value="120" />
                        </div>
                    </div>
                    <div>
                        <div className="mb-2 text-foreground-quadranary">Layout</div>
                        <div className="grid grid-cols-2 gap-1.5 font-mono">
                            <Readout label="W" value="296" />
                            <Readout label="H" value="72" />
                        </div>
                    </div>
                    <div>
                        <div className="mb-2 text-foreground-quadranary">Typography</div>
                        <div className="flex flex-col gap-1.5">
                            <div className="rounded-sm bg-background-tertiary px-2 py-1 text-foreground-secondary">Serif</div>
                            <div className="grid grid-cols-2 gap-1.5 font-mono">
                                <Readout label="Aa" value="30" />
                                <Readout label="↕" value="1.05" />
                            </div>
                        </div>
                    </div>
                    <div>
                        <div className="mb-2 text-foreground-quadranary">Fill</div>
                        <div className="flex items-center gap-2 rounded-sm bg-background-tertiary px-2 py-1 font-mono text-foreground-secondary">
                            <motion.span
                                className="h-3 w-3 rounded-xs border border-border-hover"
                                initial={false}
                                animate={{ backgroundColor: applied ? '#7a3b1f' : '#1d1b18' }}
                            />
                            {applied ? '7A3B1F' : '1D1B18'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

const statusMotion = {
    initial: { opacity: 0, y: 4 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -4 },
    transition: { duration: 0.2 },
};

function Readout({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center gap-1.5 rounded-sm bg-background-tertiary px-2 py-1">
            <span className="text-foreground-quadranary">{label}</span>
            <span className="text-foreground-secondary">{value}</span>
        </div>
    );
}
