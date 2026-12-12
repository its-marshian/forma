'use client';

import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { motion, useScroll, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';

import { GET_STARTED_ROUTE } from '@/utils/constants';
import { EASE_SOFT, Eyebrow, Magnetic, Reveal, SpotlightCard } from './motion';

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: ReactNode; body?: string }) {
    return (
        <Reveal>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2 className="font-display max-w-3xl text-4xl font-medium leading-[1.04] text-foreground-primary sm:text-5xl">
                {title}
            </h2>
            {body && <p className="mt-5 max-w-xl text-lg text-foreground-secondary">{body}</p>}
        </Reveal>
    );
}

/* ------------------------------------------------------------------ Marquee */

const BUSINESSES = [
    'Cafés',
    'Design studios',
    'Portfolios',
    'Clinics',
    'Restaurants',
    'Photographers',
    'Online shops',
    'Agencies',
    'Yoga studios',
    'Architects',
    'Events',
    'Consultants',
];

export function MarqueeSection() {
    return (
        <section className="border-y border-border py-8">
            <div className="mx-auto mb-5 max-w-6xl px-6 text-center font-mono text-mini uppercase tracking-wider text-foreground-quadranary">
                Made for every kind of business
            </div>
            <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
                <motion.div
                    className="flex w-max gap-3"
                    animate={{ x: ['0%', '-50%'] }}
                    transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
                >
                    {[...BUSINESSES, ...BUSINESSES].map((name, index) => (
                        <span
                            key={`${name}-${index}`}
                            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-background-primary px-4 py-2 text-regular text-foreground-secondary transition-colors hover:border-straw-400/50 hover:text-foreground-primary"
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-straw-400/70" />
                            {name}
                        </span>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

/* ------------------------------------------------------------- How it works */

const STEPS: { title: string; body: string; visual: ReactNode }[] = [
    {
        title: 'Describe',
        body: 'Tell Lathe what your business does and who it is for. You get a complete, working site in minutes, not a template.',
        visual: (
            <div className="rounded-md border border-border bg-background-secondary p-3 text-small text-foreground-secondary transition-colors duration-300 group-hover:border-straw-400/40">
                A coffee shop on the harbour. Warm, simple, with our menu and opening hours.
                <span className="ml-0.5 inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-straw-400" />
            </div>
        ),
    },
    {
        title: 'Shape',
        body: 'Click any word, image or section to change it, like in a design tool. Or select it and ask the AI in plain words.',
        visual: (
            <div className="relative rounded-md border border-border bg-background-secondary px-3 py-4">
                <div className="relative inline-block">
                    <div
                        className="pointer-events-none absolute -inset-1 border border-straw-400/0 transition-colors duration-300 group-hover:border-straw-400"
                        aria-hidden="true"
                    />
                    <span className="text-regular-plus text-foreground-primary">Slow coffee, by the water.</span>
                </div>
                <div className="mt-3 flex gap-1.5 font-mono text-micro text-foreground-tertiary">
                    <span className="rounded-xs bg-background-tertiary px-1.5 py-0.5">W 296</span>
                    <span className="rounded-xs bg-background-tertiary px-1.5 py-0.5">H 72</span>
                    <span className="rounded-xs bg-background-tertiary px-1.5 py-0.5 transition-colors group-hover:text-foreground-brand">
                        30 px
                    </span>
                </div>
            </div>
        ),
    },
    {
        title: 'Export',
        body: 'Take the real code with you: a standard Next.js app to hand to a developer or host anywhere.',
        visual: (
            <div className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md border border-border bg-background-secondary px-3 py-3">
                <div className="absolute inset-y-0 left-0 w-0 bg-foreground-positive/10 transition-[width] duration-700 ease-soft group-hover:w-full" />
                <div className="relative flex min-w-0 items-center gap-2">
                    <Icons.Code className="h-4 w-4 flex-shrink-0 text-foreground-tertiary" />
                    <span className="truncate font-mono text-small text-foreground-secondary">harbour-coffee.zip</span>
                </div>
                <span className="relative flex items-center gap-1.5 text-mini text-foreground-positive">
                    <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
                        <span className="relative h-1.5 w-1.5 rounded-full bg-current" />
                    </span>
                    Ready
                </span>
            </div>
        ),
    },
];

export function HowItWorksSection() {
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
    const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

    return (
        <section id="how" className="scroll-mt-20 px-6 py-32">
            <div className="mx-auto max-w-6xl">
                <SectionHeading eyebrow="How it works" title="From a sentence to a finished design." />
                <div ref={ref} className="relative mt-16">
                    {/* Progress line that draws as you scroll */}
                    <div className="absolute left-0 right-0 top-0 hidden h-px bg-border md:block" aria-hidden="true">
                        <motion.div className="h-full origin-left bg-temper" style={{ scaleX: lineScale }} />
                    </div>
                    <div className="grid gap-5 pt-0 md:grid-cols-3 md:pt-10">
                        {STEPS.map((step, index) => (
                            <Reveal key={step.title} delay={index * 0.12}>
                                <SpotlightCard className="h-full" tilt={4}>
                                    <div className="relative flex h-full flex-col gap-6 p-6 sm:p-8">
                                        <div className="flex items-baseline gap-3">
                                            <span className="font-mono text-small text-foreground-quadranary transition-colors group-hover:text-foreground-brand">
                                                {String(index + 1).padStart(2, '0')}
                                            </span>
                                            <h3 className="font-display text-title3 font-medium text-foreground-primary">
                                                {step.title}
                                            </h3>
                                        </div>
                                        {step.visual}
                                        <p className="text-regular text-foreground-secondary">{step.body}</p>
                                    </div>
                                </SpotlightCard>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

/* ---------------------------------------------------------------- Features */

function BentoCard({
    title,
    body,
    visual,
    className,
    delay,
}: {
    title: string;
    body: string;
    visual: ReactNode;
    className?: string;
    delay: number;
}) {
    return (
        <Reveal delay={delay} className={className}>
            <SpotlightCard className="h-full" tilt={3}>
                <div className="relative flex h-full flex-col">
                    <div className="relative flex h-52 items-center justify-center overflow-hidden border-b border-border bg-background px-6">
                        {visual}
                    </div>
                    <div className="p-6">
                        <h3 className="text-large-plus text-foreground-primary">{title}</h3>
                        <p className="mt-2 text-regular text-foreground-secondary">{body}</p>
                    </div>
                </div>
            </SpotlightCard>
        </Reveal>
    );
}

const dotGrid = {
    backgroundImage: 'radial-gradient(circle, hsl(220 4% 20%) 1px, transparent 1px)',
    backgroundSize: '14px 14px',
};

function ClickToEditVisual() {
    return (
        <div className="absolute inset-0 flex items-center justify-center" style={dotGrid}>
            <div className="relative w-[78%] max-w-md rounded-sm bg-[#f1f3f6] p-6 text-[#14161a] shadow-lg">
                <div className="mb-3 h-1.5 w-12 rounded-full bg-[#14161a]/20" />
                <div className="relative inline-block">
                    <span className="absolute -top-5 left-0 rounded-xs bg-straw-400 px-1 font-mono text-[10px] leading-4 text-primary-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        h2 · 248 × 40
                    </span>
                    <div className="pointer-events-none absolute -inset-1 border border-transparent transition-colors duration-200 group-hover:border-straw-400">
                        {['-left-1 -top-1', '-right-1 -top-1', '-left-1 -bottom-1', '-right-1 -bottom-1'].map((pos) => (
                            <span
                                key={pos}
                                className={`absolute ${pos} h-1.5 w-1.5 scale-0 border border-straw-500 bg-white transition-transform duration-200 group-hover:scale-100`}
                            />
                        ))}
                    </div>
                    <span className="text-2xl font-semibold tracking-tight transition-[letter-spacing] duration-500 group-hover:tracking-normal">
                        Studio Nord
                    </span>
                </div>
                <div className="mt-3 h-1.5 w-40 rounded-full bg-[#14161a]/15" />
                <div className="mt-1.5 h-1.5 w-28 rounded-full bg-[#14161a]/15" />
            </div>
            <div className="absolute right-4 top-4 flex flex-col gap-1 font-mono text-micro">
                {[
                    ['W', '248'],
                    ['H', '40'],
                    ['LS', '-1%'],
                ].map(([label, value]) => (
                    <span
                        key={label}
                        className="flex gap-2 rounded-xs border border-border bg-background-secondary px-1.5 py-0.5 text-foreground-tertiary transition-colors group-hover:text-foreground-secondary"
                    >
                        <span className="text-foreground-quadranary">{label}</span>
                        {value}
                    </span>
                ))}
            </div>
        </div>
    );
}

function AskAiVisual() {
    return (
        <div className="flex w-full max-w-[16rem] flex-col gap-2">
            <div className="self-end rounded-lg rounded-br-xs bg-background-tertiary px-3 py-2 text-small text-foreground-primary">
                Make the button bolder
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background-secondary px-3 py-2">
                <span className="h-1 w-8 rounded-full bg-temper bg-[length:200%_100%] transition-[background-position] duration-[1500ms] ease-linear group-hover:bg-[position:100%_0]" />
                <span className="text-mini text-foreground-secondary">Restyling button…</span>
            </div>
            <span className="mt-1 self-start rounded-md bg-foreground-primary px-4 py-2 text-small font-medium text-background transition-all duration-500 group-hover:scale-105 group-hover:bg-straw-500 group-hover:text-straw-950">
                Book a table
            </span>
        </div>
    );
}

function DevicesVisual() {
    return (
        <div className="absolute inset-0 flex items-center justify-center" style={dotGrid}>
            <div className="flex h-36 w-60 flex-col overflow-hidden rounded-md border-2 border-background-tertiary bg-[#f1f3f6] p-2 transition-all duration-700 ease-soft group-hover:w-[5.5rem]">
                <div className="mb-2 flex items-center justify-between">
                    <span className="h-1.5 w-8 rounded-full bg-[#14161a]/40" />
                    <span className="h-1.5 w-12 rounded-full bg-[#14161a]/15 transition-opacity group-hover:opacity-0" />
                </div>
                <div className="grid flex-1 grid-cols-2 gap-1.5 transition-all duration-700 group-hover:grid-cols-1">
                    <div className="rounded-xs bg-[#14161a]/15" />
                    <div className="rounded-xs bg-gradient-to-br from-[#9fb4d6] to-[#4c6a9e]" />
                </div>
            </div>
            <span className="absolute bottom-3 font-mono text-micro text-foreground-tertiary">
                <span className="group-hover:hidden">1440 × 900</span>
                <span className="hidden group-hover:inline">390 × 844</span>
            </span>
        </div>
    );
}

function UndoVisual() {
    return (
        <div className="flex w-full max-w-[15rem] flex-col gap-1">
            {['Warmer heading', 'Added opening hours', 'New menu section', 'First draft'].map((label, index) => (
                <div
                    key={label}
                    className={cn(
                        'flex items-center justify-between rounded-md px-3 py-1.5 text-mini transition-all duration-300',
                        index === 0 && 'bg-background-tertiary text-foreground-primary group-hover:bg-transparent group-hover:text-foreground-quadranary',
                        index === 1 && 'text-foreground-tertiary group-hover:border-l-2 group-hover:border-straw-400 group-hover:bg-straw-400/15 group-hover:text-foreground-primary',
                        index > 1 && 'text-foreground-tertiary',
                    )}
                >
                    {label}
                    <span className="font-mono text-micro text-foreground-quadranary">v{12 - index}</span>
                </div>
            ))}
        </div>
    );
}

function TogetherVisual() {
    return (
        <div className="absolute inset-0" style={dotGrid}>
            {(
                [
                    ['Maya', '#2f55c8', 'left-[22%] top-[30%]', 'group-hover:translate-x-10 group-hover:translate-y-6'],
                    ['Jon', '#be8427', 'left-[58%] top-[55%]', 'group-hover:-translate-x-8 group-hover:-translate-y-5'],
                    ['Ana', '#6b3e8c', 'left-[40%] top-[68%]', 'group-hover:translate-x-6 group-hover:-translate-y-10'],
                ] as const
            ).map(([name, color, pos, move]) => (
                <div key={name} className={`absolute ${pos} transition-transform duration-700 ease-soft ${move}`}>
                    <svg width="14" height="14" viewBox="0 0 14 14">
                        <path d="M1 1l4.5 11 1.6-4.4L11.5 6z" fill={color} stroke="white" strokeWidth="1" />
                    </svg>
                    <span className="ml-3 rounded-sm px-1.5 py-0.5 text-[10px] text-white" style={{ backgroundColor: color }}>
                        {name}
                    </span>
                </div>
            ))}
        </div>
    );
}

function ExportVisual() {
    return (
        <div className="w-full max-w-xs">
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background-secondary px-3 py-2.5">
                <Icons.Code className="h-3.5 w-3.5 text-foreground-tertiary" />
                <span className="flex-1 font-mono text-small text-foreground-secondary">studio-nord.zip</span>
                <span className="rounded-md bg-primary px-2 py-0.5 text-mini font-medium text-primary-foreground">Export</span>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-background-tertiary">
                <div className="h-full w-0 bg-temper transition-[width] duration-1000 ease-soft group-hover:w-full" />
            </div>
            <div className="mt-2 flex justify-between font-mono text-micro text-foreground-quadranary">
                <span>Packing</span>
                <span className="text-foreground-positive opacity-0 transition-opacity delay-700 duration-300 group-hover:opacity-100">
                    Ready ✓
                </span>
            </div>
        </div>
    );
}

function FormsVisual() {
    return (
        <div className="relative w-full max-w-xs">
            <div className="rounded-lg border border-border bg-background-secondary p-3">
                <div className="mb-2 h-6 rounded-sm border border-border bg-background px-2 text-mini leading-6 text-foreground-tertiary">
                    sam@example.com
                </div>
                <div className="h-10 rounded-sm border border-border bg-background px-2 pt-1 text-mini text-foreground-tertiary">
                    Do you cater for events?
                </div>
            </div>
            <div className="absolute -right-2 -top-4 flex translate-y-2 items-center gap-2 rounded-lg border border-border bg-background-primary px-3 py-2 opacity-0 shadow-lg transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                <Icons.ChatBubble className="h-3.5 w-3.5 text-foreground-brand" />
                <span className="text-mini text-foreground-primary">New message in your inbox</span>
            </div>
        </div>
    );
}

export function FeaturesSection() {
    return (
        <section id="features" className="scroll-mt-20 px-6 py-32">
            <div className="mx-auto max-w-6xl">
                <SectionHeading
                    eyebrow="What you get"
                    title={
                        <>
                            A design tool and a builder,
                            <br className="hidden sm:block" /> finally in one place.
                        </>
                    }
                    body="Everything here is part of Lathe today."
                />
                <div className="mt-16 grid gap-5 md:grid-cols-6">
                    <BentoCard
                        className="md:col-span-4"
                        delay={0}
                        title="Click to edit, like a design tool"
                        body="Select any text, image or section and change it directly: size, spacing, type and colour, with exact numbers."
                        visual={<ClickToEditVisual />}
                    />
                    <BentoCard
                        className="md:col-span-2"
                        delay={0.08}
                        title="Ask the AI"
                        body="Select anything and describe the change in plain words."
                        visual={<AskAiVisual />}
                    />
                    <BentoCard
                        className="md:col-span-2"
                        delay={0}
                        title="Phone and desktop"
                        body="See every page at both sizes, side by side."
                        visual={<DevicesVisual />}
                    />
                    <BentoCard
                        className="md:col-span-2"
                        delay={0.08}
                        title="Undo anything"
                        body="Every change is a version. Step back any time."
                        visual={<UndoVisual />}
                    />
                    <BentoCard
                        className="md:col-span-2"
                        delay={0.16}
                        title="Build together"
                        body="Invite your team and clients into the project."
                        visual={<TogetherVisual />}
                    />
                    <BentoCard
                        className="md:col-span-3"
                        delay={0}
                        title="Real code, yours to keep"
                        body="Export a standard Next.js app to hand to a developer or host anywhere."
                        visual={<ExportVisual />}
                    />
                    <BentoCard
                        className="md:col-span-3"
                        delay={0.08}
                        title="Contact forms that just work"
                        body="Visitors' messages arrive in your email. No set-up, no plugins."
                        visual={<FormsVisual />}
                    />
                </div>
            </div>
        </section>
    );
}

/* -------------------------------------------------------------------- Code */

const CODE: { indent: number; changed?: boolean; tokens: ReactNode }[] = [
    { indent: 0, tokens: <><Tok k>export default function</Tok> <Tok f>Home</Tok>() {'{'}</> },
    { indent: 1, tokens: <><Tok k>return</Tok> (</> },
    { indent: 2, tokens: <>&lt;<Tok t>section</Tok> <Tok a>className</Tok>=<Tok s>&quot;px-6 pt-16&quot;</Tok>&gt;</> },
    { indent: 3, changed: true, tokens: <>&lt;<Tok t>h1</Tok> <Tok a>className</Tok>=<Tok s>&quot;font-serif text-5xl text-[#7a3b1f]&quot;</Tok>&gt;</> },
    { indent: 4, changed: true, tokens: <>Slow coffee, warm welcome.</> },
    { indent: 3, tokens: <>&lt;/<Tok t>h1</Tok>&gt;</> },
    { indent: 3, changed: true, tokens: <>&lt;<Tok t>OpeningHours</Tok> <Tok a>from</Tok>=<Tok s>&quot;7:00&quot;</Tok> <Tok a>to</Tok>=<Tok s>&quot;17:00&quot;</Tok> /&gt;</> },
    { indent: 2, tokens: <>&lt;/<Tok t>section</Tok>&gt;</> },
    { indent: 1, tokens: <>);</> },
    { indent: 0, tokens: <>{'}'}</> },
];

export function CodeSection() {
    return (
        <section className="relative overflow-hidden border-y border-border bg-background-primary px-6 py-32">
            <div className="mx-auto grid max-w-6xl items-center gap-16 md:grid-cols-2">
                <div>
                    <SectionHeading
                        eyebrow="Real code, underneath"
                        title="Every click writes code you own."
                        body="Lathe saves each change as standard Next.js, React and Tailwind. You never have to look at it, but it is always there: download it any time, and a developer can pick it up without starting over."
                    />
                    <ul className="mt-8 flex flex-col gap-3 text-regular text-foreground-secondary">
                        {[
                            'No lock-in: take your site anywhere',
                            'Every AI change can be undone in one click',
                            'Import an existing Next.js and Tailwind project',
                        ].map((item, index) => (
                            <Reveal key={item} delay={0.1 + index * 0.08} y={10}>
                                <li className="flex items-center gap-3">
                                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-straw-400/15">
                                        <Icons.Check className="h-3 w-3 text-foreground-brand" />
                                    </span>
                                    {item}
                                </li>
                            </Reveal>
                        ))}
                    </ul>
                </div>
                <Reveal delay={0.1}>
                    <div className="[perspective:1600px]">
                        <motion.div
                            initial={{ rotateY: -14, rotateX: 6 }}
                            whileInView={{ rotateY: -6, rotateX: 2 }}
                            whileHover={{ rotateY: 0, rotateX: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, ease: EASE_SOFT }}
                            className="overflow-hidden rounded-xl border border-border bg-background shadow-2xl"
                        >
                            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                                <span className="flex items-center gap-2 font-mono text-mini text-foreground-tertiary">
                                    <Icons.Code className="h-3.5 w-3.5" />
                                    app/page.tsx
                                </span>
                                <span className="rounded-xs bg-straw-400/15 px-1.5 py-0.5 font-mono text-micro text-foreground-brand">
                                    +3 lines
                                </span>
                            </div>
                            <pre className="overflow-x-auto py-4 font-mono text-[12.5px] leading-6 text-foreground-secondary">
                                {CODE.map((line, index) => (
                                    <motion.div
                                        key={index}
                                        initial={{ opacity: 0, x: -8 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: 0.3 + index * 0.06, duration: 0.4 }}
                                        className={cn(
                                            'border-l-2 pr-4',
                                            line.changed ? 'border-straw-400 bg-straw-400/10' : 'border-transparent',
                                        )}
                                    >
                                        <span className="inline-block w-10 select-none pr-3 text-right text-foreground-quadranary">
                                            {index + 1}
                                        </span>
                                        {'  '.repeat(line.indent)}
                                        {line.tokens}
                                    </motion.div>
                                ))}
                            </pre>
                        </motion.div>
                    </div>
                </Reveal>
            </div>
        </section>
    );
}

/** Syntax colours stay neutral, with straw kept for strings so the accent is not diluted. */
function Tok({ k, f, t, a, s, children }: { k?: boolean; f?: boolean; t?: boolean; a?: boolean; s?: boolean; children: ReactNode }) {
    const className = k
        ? 'text-foreground-tertiary'
        : f || t
          ? 'text-foreground-primary'
          : a
            ? 'text-foreground-secondary'
            : s
              ? 'text-straw-300'
              : '';
    return <span className={className}>{children}</span>;
}

/* ---------------------------------------------------------------- Examples */

const EXAMPLES: {
    prompt: string;
    name: string;
    bg: string;
    fg: string;
    accent: string;
    font: string;
    headline: string;
    layout: 'split' | 'centered' | 'grid';
}[] = [
    {
        prompt: 'An architecture studio in Oslo. Minimal, lots of white space.',
        name: 'Studio Nord',
        bg: '#f1f3f6',
        fg: '#14161a',
        accent: 'linear-gradient(135deg,#9fb4d6,#4c6a9e)',
        font: 'font-sans tracking-tight',
        headline: 'Buildings that breathe.',
        layout: 'split',
    },
    {
        prompt: 'A calm yoga studio in Lisbon with class times and booking.',
        name: 'Sol Yoga',
        bg: '#efe6da',
        fg: '#3d2f24',
        accent: 'linear-gradient(135deg,#e2b48d,#b06e4a)',
        font: 'font-serif italic',
        headline: 'Breathe in. Slow down.',
        layout: 'centered',
    },
    {
        prompt: 'A ceramics shop. Earthy, handmade, with a product grid.',
        name: 'Kiln & Co',
        bg: '#1e1c1a',
        fg: '#efe8dc',
        accent: 'linear-gradient(135deg,#8c9a7a,#4f5a43)',
        font: 'font-serif',
        headline: 'Made by hand, fired with care.',
        layout: 'grid',
    },
    {
        prompt: 'A portfolio for a product designer. Bold and playful.',
        name: 'Rae Okafor',
        bg: '#f5f0ff',
        fg: '#1b1530',
        accent: 'linear-gradient(135deg,#a78bfa,#6b3e8c)',
        font: 'font-sans font-black tracking-tight',
        headline: 'I design things people love to use.',
        layout: 'split',
    },
];

function ExampleSite({ example }: { example: (typeof EXAMPLES)[number] }) {
    return (
        <div className="aspect-[4/3] overflow-hidden rounded-md" style={{ backgroundColor: example.bg, color: example.fg }}>
            <div className="flex items-center justify-between px-4 py-2.5 text-[9px]">
                <span className="font-semibold uppercase tracking-wider">{example.name}</span>
                <span className="flex gap-2 opacity-60">
                    <span>Work</span>
                    <span>About</span>
                    <span>Contact</span>
                </span>
            </div>
            {example.layout === 'split' && (
                <div className="grid grid-cols-2 gap-3 px-4 pt-3">
                    <div className={`text-[19px] leading-[1.05] ${example.font}`}>{example.headline}</div>
                    <div className="aspect-[4/5] rounded-sm" style={{ background: example.accent }} />
                </div>
            )}
            {example.layout === 'centered' && (
                <div className="flex flex-col items-center px-4 pt-5 text-center">
                    <div className="mb-3 h-14 w-14 rounded-full" style={{ background: example.accent }} />
                    <div className={`text-[19px] leading-[1.05] ${example.font}`}>{example.headline}</div>
                    <span className="mt-3 rounded-full px-3 py-1 text-[8px]" style={{ backgroundColor: example.fg, color: example.bg }}>
                        Book a class
                    </span>
                </div>
            )}
            {example.layout === 'grid' && (
                <div className="px-4 pt-2">
                    <div className={`mb-3 text-[17px] leading-[1.05] ${example.font}`}>{example.headline}</div>
                    <div className="grid grid-cols-3 gap-1.5">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="aspect-square rounded-sm" style={{ background: example.accent, opacity: 1 - i * 0.18 }} />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export function ExamplesSection() {
    return (
        <section className="px-6 py-32">
            <div className="mx-auto max-w-6xl">
                <SectionHeading
                    eyebrow="Examples"
                    title="One sentence in. A site with taste out."
                    body="Each site starts from a description like these, then you shape it by hand until it is yours."
                />
                <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {EXAMPLES.map((example, index) => (
                        <Reveal key={example.name} delay={(index % 2) * 0.1}>
                            <SpotlightCard tilt={5}>
                                <div className="p-3">
                                    <div className="overflow-hidden rounded-md transition-transform duration-700 ease-soft group-hover:scale-[1.02]">
                                        <ExampleSite example={example} />
                                    </div>
                                    <div className="flex items-start gap-3 px-2 pb-2 pt-4">
                                        <Icons.Sparkles className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-foreground-brand" />
                                        <p className="font-mono text-mini leading-relaxed text-foreground-tertiary transition-colors group-hover:text-foreground-secondary">
                                            &ldquo;{example.prompt}&rdquo;
                                        </p>
                                    </div>
                                </div>
                            </SpotlightCard>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ----------------------------------------------------------------- Closing */

export function ClosingCtaSection() {
    return (
        <section className="px-6 py-32">
            <Reveal>
                <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl border border-border bg-background-primary px-8 py-24 text-center sm:px-16">
                    <motion.div
                        className="absolute inset-x-0 top-0 h-1 bg-temper bg-[length:200%_100%]"
                        animate={{ backgroundPosition: ['0% 0%', '100% 0%', '0% 0%'] }}
                        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                        aria-hidden="true"
                    />
                    <div
                        className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-temper opacity-[0.14] blur-[90px]"
                        aria-hidden="true"
                    />
                    <div
                        className="pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
                        style={dotGrid}
                        aria-hidden="true"
                    />
                    <div className="relative">
                        <h2 className="font-display mx-auto max-w-3xl text-4xl font-medium leading-[1.04] text-foreground-primary sm:text-6xl">
                            Your site, made in
                            <br />
                            an afternoon.
                        </h2>
                        <p className="mx-auto mt-6 max-w-lg text-lg text-foreground-secondary">
                            Describe it, shape it, export it. Your design can be finished today.
                        </p>
                        <div className="mt-10">
                            <Magnetic>
                                <Button
                                    asChild
                                    size="lg"
                                    className="group h-12 gap-2 px-6 text-regular-plus shadow-[0_0_0_1px_rgb(232_194_104/0.4),0_8px_30px_-6px_rgb(232_194_104/0.45)]"
                                >
                                    <a href={GET_STARTED_ROUTE}>
                                        Start building
                                        <Icons.ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                    </a>
                                </Button>
                            </Magnetic>
                        </div>
                    </div>
                </div>
            </Reveal>
        </section>
    );
}
