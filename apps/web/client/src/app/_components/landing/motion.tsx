'use client';

import { cn } from '@onlook/ui/utils';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useRef, type MouseEvent, type ReactNode } from 'react';

/** Lathe's default easing (design.md §5, `ease-soft`). */
export const EASE_SOFT = [0.25, 1, 0.5, 1] as const;

/** Fades and lifts its children in the first time they scroll into view. */
export function Reveal({
    children,
    delay = 0,
    y = 24,
    className,
}: {
    children: ReactNode;
    delay?: number;
    y?: number;
    className?: string;
}) {
    return (
        <motion.div
            className={className}
            initial={{ opacity: 0, y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -12% 0px' }}
            transition={{ duration: 0.7, delay, ease: EASE_SOFT }}
        >
            {children}
        </motion.div>
    );
}

/**
 * A card with a soft straw spotlight that follows the pointer and a slight 3D tilt. The tilt is
 * skipped when the visitor prefers reduced motion.
 */
export function SpotlightCard({
    children,
    className,
    tilt = 6,
}: {
    children: ReactNode;
    className?: string;
    tilt?: number;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const reduceMotion = useReducedMotion();
    const px = useMotionValue(0.5);
    const py = useMotionValue(0.5);
    const rotateX = useSpring(useTransform(py, [0, 1], [tilt, -tilt]), { stiffness: 200, damping: 20 });
    const rotateY = useSpring(useTransform(px, [0, 1], [-tilt, tilt]), { stiffness: 200, damping: 20 });

    const onMove = (event: MouseEvent<HTMLDivElement>) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        px.set(x);
        py.set(y);
        el.style.setProperty('--spot-x', `${x * 100}%`);
        el.style.setProperty('--spot-y', `${y * 100}%`);
    };
    const onLeave = () => {
        px.set(0.5);
        py.set(0.5);
    };

    return (
        <div className="[perspective:1200px]">
            <motion.div
                ref={ref}
                onMouseMove={onMove}
                onMouseLeave={onLeave}
                style={reduceMotion ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
                className={cn(
                    'group relative overflow-hidden rounded-xl border border-border bg-background-primary transition-colors duration-300 hover:border-border-hover',
                    className,
                )}
            >
                <div
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                        background:
                            'radial-gradient(420px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgb(232 194 104 / 0.09), transparent 60%)',
                    }}
                    aria-hidden="true"
                />
                {children}
            </motion.div>
        </div>
    );
}

/** Pulls its child gently towards the pointer, like a magnet. */
export function Magnetic({ children, strength = 0.25 }: { children: ReactNode; strength?: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const x = useSpring(0, { stiffness: 250, damping: 18 });
    const y = useSpring(0, { stiffness: 250, damping: 18 });
    const reduceMotion = useReducedMotion();

    return (
        <motion.div
            ref={ref}
            className="inline-block"
            style={reduceMotion ? undefined : { x, y }}
            onMouseMove={(event) => {
                const rect = ref.current?.getBoundingClientRect();
                if (!rect) return;
                x.set((event.clientX - rect.left - rect.width / 2) * strength);
                y.set((event.clientY - rect.top - rect.height / 2) * strength);
            }}
            onMouseLeave={() => {
                x.set(0);
                y.set(0);
            }}
        >
            {children}
        </motion.div>
    );
}

/** Mono, upper-case label above a section heading. */
export function Eyebrow({ children }: { children: ReactNode }) {
    return (
        <div className="mb-4 flex items-center gap-2 font-mono text-mini uppercase tracking-wider text-foreground-brand">
            <span className="h-px w-6 bg-straw-400/60" aria-hidden="true" />
            {children}
        </div>
    );
}
