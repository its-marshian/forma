'use client';

import {
    AnimatePresence,
    motion,
    useMotionValue,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform,
} from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';

import { GET_STARTED_ROUTE } from '@/utils/constants';
import { EASE_SOFT, Magnetic } from '../landing/motion';
import { ProductShot } from '../landing/product-shot';
import { CreateError } from './create-error';
import { HighDemand } from './high-demand';
import { MobileEmailCapture } from './mobile-email-capture';

const WORDS = ['website', 'portfolio', 'online shop', 'landing page', 'booking site'];

const fadeUp = (delay: number) => ({
    initial: { opacity: 0, y: 16, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: { duration: 0.7, delay, ease: EASE_SOFT },
});

function RotatingWord() {
    const reduceMotion = useReducedMotion();
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (reduceMotion) return;
        const timer = setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2400);
        return () => clearInterval(timer);
    }, [reduceMotion]);

    return (
        <span className="relative inline-flex justify-center whitespace-nowrap">
            <AnimatePresence mode="wait" initial={false}>
                <motion.span
                    key={WORDS[index]}
                    className="inline-block bg-temper bg-clip-text pb-[0.08em] text-transparent"
                    initial={{ y: '0.6em', opacity: 0, filter: 'blur(8px)' }}
                    animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                    exit={{ y: '-0.6em', opacity: 0, filter: 'blur(8px)' }}
                    transition={{ duration: 0.32, ease: EASE_SOFT }}
                >
                    {WORDS[index]}.
                </motion.span>
            </AnimatePresence>
        </span>
    );
}

/** A floating card around the product shot, set at its own depth in the 3D stage. */
function FloatingChip({
    children,
    className,
    depth,
    delay,
}: {
    children: ReactNode;
    className: string;
    depth: number;
    delay: number;
}) {
    return (
        <motion.div
            className={`absolute z-10 hidden xl:block ${className}`}
            style={{ transform: `translateZ(${depth}px)` }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay, ease: EASE_SOFT }}
        >
            <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 5 + delay, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-xl border border-border bg-background-primary/90 p-3 shadow-xl backdrop-blur-md"
            >
                {children}
            </motion.div>
        </motion.div>
    );
}

/** The product shot on a 3D stage: tilted back at first, it straightens as you scroll. */
function HeroStage() {
    const ref = useRef<HTMLDivElement>(null);
    const reduceMotion = useReducedMotion();
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
    const rotateX = useTransform(scrollYProgress, [0, 1], [22, 0]);
    const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);

    const pointerX = useMotionValue(0);
    const pointerY = useMotionValue(0);
    const tiltY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-4, 4]), { stiffness: 120, damping: 20 });
    const tiltX = useSpring(useTransform(pointerY, [-0.5, 0.5], [3, -3]), { stiffness: 120, damping: 20 });
    const combinedX = useTransform([rotateX, tiltX], ([a, b]) => Number(a) + Number(b));

    return (
        <div
            ref={ref}
            className="relative mt-16 w-full [perspective:2000px] sm:mt-20"
            onMouseMove={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
                pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
            }}
            onMouseLeave={() => {
                pointerX.set(0);
                pointerY.set(0);
            }}
        >
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.45, ease: EASE_SOFT }}
                style={
                    reduceMotion
                        ? undefined
                        : { rotateX: combinedX, rotateY: tiltY, scale, transformStyle: 'preserve-3d' }
                }
                className="relative origin-[50%_0%]"
            >
                {/* Temper glow under the stage */}
                <div
                    className="absolute -inset-x-10 -bottom-10 top-1/3 -z-10 rounded-[40px] bg-temper opacity-25 blur-[80px]"
                    aria-hidden="true"
                />
                <ProductShot />

                <FloatingChip className="-left-28 top-24" depth={80} delay={0.9}>
                    <div className="mb-2 text-mini text-foreground-tertiary">Site colours</div>
                    <div className="flex gap-1.5">
                        {['#1d1b18', '#7a3b1f', '#c9b79c', '#f4f0e8'].map((color) => (
                            <span
                                key={color}
                                className="h-7 w-7 rounded-md border border-border-hover"
                                style={{ backgroundColor: color }}
                            />
                        ))}
                    </div>
                    <div className="mt-2 font-mono text-micro text-foreground-quadranary">4 swatches · AA</div>
                </FloatingChip>

                <FloatingChip className="-right-28 top-16" depth={120} delay={1.1}>
                    <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground-positive/15 text-foreground-positive">
                            <Icons.Globe className="h-3.5 w-3.5" />
                        </span>
                        <div>
                            <div className="text-small text-foreground-primary">Published</div>
                            <div className="font-mono text-micro text-foreground-tertiary">harbour-coffee.com</div>
                        </div>
                    </div>
                </FloatingChip>

                <FloatingChip className="-right-24 bottom-4" depth={60} delay={1.3}>
                    <div className="mb-2 flex items-center justify-between gap-6 text-mini text-foreground-tertiary">
                        Phone
                        <span className="font-mono text-micro">390 × 844</span>
                    </div>
                    <div className="h-36 w-20 overflow-hidden rounded-lg border-2 border-background-tertiary bg-[#f4f0e8] p-1.5 text-[#1d1b18]">
                        <div className="mb-1.5 text-[6px] font-semibold tracking-wide">HARBOUR</div>
                        <div className="font-serif text-[10px] leading-[1.05]">Slow coffee, warm welcome.</div>
                        <div className="mt-1.5 h-10 rounded-[2px] bg-gradient-to-br from-[#c9b79c] to-[#8a6f52]" />
                        <div className="mt-1.5 h-1 w-10 rounded-full bg-[#1d1b18]/20" />
                        <div className="mt-1 h-1 w-8 rounded-full bg-[#1d1b18]/20" />
                    </div>
                </FloatingChip>

                <FloatingChip className="-left-24 bottom-12" depth={100} delay={1.5}>
                    <div className="flex items-center gap-2 text-mini">
                        <Icons.Reset className="h-3.5 w-3.5 text-foreground-tertiary" />
                        <span className="text-foreground-secondary">Version saved</span>
                        <span className="font-mono text-micro text-foreground-quadranary">v12</span>
                    </div>
                </FloatingChip>
            </motion.div>
        </div>
    );
}

export function Hero() {
    return (
        <section className="relative w-full overflow-hidden px-6 pb-24 pt-32 sm:pt-40">
            {/* Canvas dot grid, fading out towards the edges */}
            <div
                className="pointer-events-none absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_70%)]"
                style={{
                    backgroundImage: 'radial-gradient(circle, hsl(220 4% 24%) 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                }}
                aria-hidden="true"
            />
            {/* Slow-drifting temper light behind the headline */}
            <motion.div
                className="pointer-events-none absolute left-1/2 top-24 h-72 w-[46rem] -translate-x-1/2 rounded-full bg-temper opacity-[0.12] blur-[100px]"
                animate={{ x: ['-52%', '-48%', '-52%'], scale: [1, 1.08, 1] }}
                transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
                aria-hidden="true"
            />

            <div className="relative mx-auto flex max-w-6xl flex-col items-center text-center">
                <motion.a
                    {...fadeUp(0)}
                    href="#features"
                    className="group mb-8 inline-flex items-center gap-2 rounded-full border border-border bg-background-primary/80 py-1 pl-1 pr-3 text-mini text-foreground-secondary backdrop-blur transition-colors hover:border-border-hover hover:text-foreground-primary"
                >
                    <span className="rounded-full bg-straw-400/15 px-2 py-0.5 font-mono uppercase tracking-wider text-foreground-brand">
                        New
                    </span>
                    Select anything and ask the AI to change it
                    <Icons.ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </motion.a>

                <motion.h1
                    {...fadeUp(0.08)}
                    className="font-display max-w-5xl text-[2.5rem] font-medium leading-[1] text-foreground-primary sm:text-6xl lg:text-[5.25rem]"
                >
                    The design tool <br className="hidden sm:block" />
                    that ships your <RotatingWord />
                </motion.h1>

                <motion.p
                    {...fadeUp(0.18)}
                    className="mt-7 max-w-2xl text-lg text-balance text-foreground-secondary sm:text-xl"
                >
                    Describe your business, then shape every pixel on a real canvas. Lathe writes production code as
                    you design, and publishes it in one click.
                </motion.p>

                <HighDemand />
                <CreateError />

                <motion.div {...fadeUp(0.28)} className="mt-10 hidden flex-row items-center gap-3 sm:flex">
                    <Magnetic>
                        <Button asChild size="lg" className="group h-12 gap-2 px-6 text-regularPlus shadow-[0_0_0_1px_rgb(232_194_104/0.4),0_8px_30px_-6px_rgb(232_194_104/0.45)]">
                            <a href={GET_STARTED_ROUTE}>
                                Start building free
                                <Icons.ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </a>
                        </Button>
                    </Magnetic>
                    <Button asChild size="lg" variant="ghost" className="group h-12 gap-2 px-5 text-regularPlus text-foreground-secondary">
                        <a href="#how">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border transition-colors group-hover:border-straw-400/60">
                                <Icons.Play className="h-2.5 w-2.5" />
                            </span>
                            See how it works
                        </a>
                    </Button>
                </motion.div>
                <motion.div
                    {...fadeUp(0.36)}
                    className="mt-6 hidden items-center gap-5 font-mono text-mini text-foreground-tertiary sm:flex"
                >
                    {['No code needed', 'Your code, always', 'Free in beta'].map((item) => (
                        <span key={item} className="flex items-center gap-1.5">
                            <Icons.Check className="h-3 w-3 text-foreground-brand" />
                            {item}
                        </span>
                    ))}
                </motion.div>
                <div className="mt-8 flex w-full justify-center sm:hidden">
                    <MobileEmailCapture />
                </div>

                <HeroStage />
            </div>
        </section>
    );
}
