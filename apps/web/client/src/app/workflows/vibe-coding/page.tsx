'use client';

import { CreateManagerProvider } from '@/components/store/create';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import { Routes, GET_STARTED_ROUTE } from '@/utils/constants';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { motion } from 'motion/react';
import { UnicornBackground } from '../../_components/hero/unicorn-background';
import { CTASection } from '../../_components/landing-page/cta-section';
import { FAQSection } from '../../_components/landing-page/faq-section';
import { OnlookInterfaceMockup } from '../../_components/landing-page/onlook-interface-mockup';
import { WebsiteLayout } from '../../_components/website-layout';

// Helper function for blur animations
const getBlurAnimationProps = (delay: number = 0) => ({
    initial: { opacity: 0, filter: 'blur(4px)' },
    whileInView: { opacity: 1, filter: 'blur(0px)' },
    viewport: { once: true, margin: '-100px 0px -100px 0px', amount: 0.3 },
    transition: {
        duration: 0.6,
        delay,
        ease: [0.25, 0.46, 0.45, 0.94] as const,
    },
    style: {
        willChange: 'opacity, filter',
        transform: 'translateZ(0)',
    },
});

function VibeCodingHero() {

    return (
        <div className="relative flex h-full w-full flex-col items-center justify-center gap-12 p-8 text-center text-lg">
            <UnicornBackground />
            <div className="relative z-20 flex max-w-3xl flex-col items-center gap-6 pt-4 pb-2">
                <motion.h1
                    className="text-foreground-secondary mb-4 text-sm font-medium tracking-wider uppercase"
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    style={{ willChange: 'opacity, filter', transform: 'translateZ(0)' }}
                >
                    Vibe Coding for Teams
                </motion.h1>
                <motion.p
                    className="text-center text-4xl !leading-[1] leading-tight font-light text-balance md:text-6xl"
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
                    style={{ willChange: 'opacity, filter', transform: 'translateZ(0)' }}
                >
                    Vibe coding has a collaboration problem
                </motion.p>
                <motion.p
                    className="text-foreground-secondary mx-auto max-w-xl text-center text-lg"
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
                    style={{ willChange: 'opacity, filter', transform: 'translateZ(0)' }}
                >
                    Most AI coding tools hide your app behind a chat. Lathe adds the missing layer —
                        a visual canvas where you see what the AI builds and refine it by clicking on it.
                </motion.p>
                <motion.div
                    className="mt-8"
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
                    style={{ willChange: 'opacity, filter', transform: 'translateZ(0)' }}
                >
                    <Button
                        asChild
                        variant="secondary"
                        size="lg"
                        className="hover:bg-foreground-primary hover:text-background-primary cursor-pointer p-6 transition-all duration-300"
                    >
                        <a href={GET_STARTED_ROUTE}>
                            Start building
                        </a>
                    </Button>
                </motion.div>
            </div>
        </div>
    );
}

export default function VibeCodingWorkflowPage() {
    return (
        <CreateManagerProvider>
            <WebsiteLayout showFooter={true}>
                {/* AI-Friendly Summary Section */}
                <section className="sr-only" aria-label="Vibe Coding Workflow Summary">
                    <h1>Vibe Coding with Lathe</h1>
                    <p>Describe what you want, see it built live and adjust it by clicking on it. Invite your team to the project to build it together.</p>
                </section>

                {/* Hero Section */}
                <div className="flex h-screen w-screen items-center justify-center" id="hero">
                    <VibeCodingHero />
                </div>

                {/* The Problem Section */}
                <section className="w-full bg-black py-32">
                    <div className="mx-auto max-w-6xl px-8">
                        <motion.h2
                            className="text-foreground-secondary mb-6 text-sm font-medium uppercase tracking-wider"
                            {...getBlurAnimationProps()}
                        >
                            The Problem
                        </motion.h2>
                        <motion.p
                            className="mb-16 max-w-3xl text-4xl font-light leading-tight text-balance md:text-5xl"
                            {...getBlurAnimationProps(0.1)}
                        >
                            Solo vibe coding doesn't scale. Teams need to share, iterate, and ship together.
                        </motion.p>

                        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
                            {[
                                {
                                    icon: Icons.Person,
                                    title: 'Solo workflow',
                                    description: 'Most AI coding tools are designed for individual use. Sharing means screenshots or screen shares.',
                                },
                                {
                                    icon: Icons.Trash,
                                    title: 'Throwaway code',
                                    description: "AI generates generic HTML/CSS. You'll rebuild it anyway to use your real components.",
                                },
                                {
                                    icon: Icons.Brand,
                                    title: 'Brand drift',
                                    description: "Every vibe-coded UI looks different. AI doesn't know your design system.",
                                },
                                {
                                    icon: Icons.QuestionMarkCircled,
                                    title: '"Now what?"',
                                    description: 'You built something cool. Now how do you share it, get feedback, or hand it off?',
                                },
                            ].map((item, index) => (
                                <motion.div
                                    key={item.title}
                                    className="flex flex-col gap-4"
                                    {...getBlurAnimationProps(0.2 + index * 0.1)}
                                >
                                    <item.icon className="text-foreground-secondary h-5 w-5" />
                                    <h3 className="text-base font-medium text-balance">{item.title}</h3>
                                    <p className="text-foreground-secondary text-base text-balance">{item.description}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* The Solution Section */}
                <section className="w-full bg-black pt-32 pb-16">
                    <div className="mx-auto max-w-6xl px-8">
                        <motion.h2
                            className="text-foreground-secondary mb-6 text-sm font-medium uppercase tracking-wider"
                            {...getBlurAnimationProps()}
                        >
                            The Solution
                        </motion.h2>
                        <motion.p
                            className="mb-24 max-w-3xl text-4xl font-light leading-tight text-balance md:text-5xl"
                            {...getBlurAnimationProps(0.1)}
                        >
                            Lathe adds the visual layer. Vibe code with your team and keep real code.
                        </motion.p>
                    </div>

                    {/* Editor Mockup - Desktop */}
                    <motion.div
                        className="hidden md:block w-screen h-[44rem] items-center justify-center mb-24"
                        {...getBlurAnimationProps(0.2)}
                    >
                        <OnlookInterfaceMockup />
                    </motion.div>

                    {/* Editor Mockup - Mobile */}
                    <motion.div
                        className="md:hidden w-screen relative overflow-hidden h-[880px]"
                        {...getBlurAnimationProps(0.2)}
                    >
                        <div className="absolute top-1/2 right-10 transform -translate-y-1/2 h-[800px] w-[1000px]">
                            <OnlookInterfaceMockup />
                        </div>
                    </motion.div>

                    <div className="mx-auto max-w-6xl px-8">
                        <div className="grid gap-8 md:grid-cols-4">
                            {[
                                {
                                    icon: Icons.Layers,
                                    title: 'Visual canvas',
                                    description: 'See and arrange AI-generated UIs spatially. Not just terminal output.',
                                },
                                {
                                    icon: Icons.Component,
                                    title: 'Your real components',
                                    description: 'AI uses your buttons, cards, layouts. Not generic HTML.',
                                },
                                {
                                    icon: Icons.Person,
                                    title: 'Team collaboration',
                                description: 'Invite your team to the project and build it together.',
                                },
                                {
                                    icon: Icons.Branch,
                                    title: 'Publish in one click',
                                description: 'Put it online at a Lathe address, or connect your own domain.',
                                },
                            ].map((item, index) => (
                                <motion.div
                                    key={item.title}
                                    className="flex flex-col gap-3"
                                    {...getBlurAnimationProps(0.3 + index * 0.1)}
                                >
                                    <item.icon className="text-foreground-secondary h-5 w-5" />
                                    <h3 className="text-base font-medium text-balance">{item.title}</h3>
                                    <p className="text-foreground-secondary text-sm text-balance">{item.description}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* How It Works Section */}
                <section className="w-full bg-black py-32">
                    <div className="mx-auto max-w-6xl px-8">
                        <motion.h2
                            className="text-foreground-secondary mb-6 text-sm font-medium uppercase tracking-wider"
                            {...getBlurAnimationProps()}
                        >
                            How It Works
                        </motion.h2>
                        <motion.p
                            className="mb-16 max-w-3xl text-4xl font-light leading-tight text-balance md:text-5xl"
                            {...getBlurAnimationProps(0.1)}
                        >
                            Describe it. Refine it. Publish it.
                        </motion.p>

                        <div className="grid gap-12 md:grid-cols-3">
                            {[
                                {
                                    step: '01',
                                    title: 'Build with any AI tool',
                                    description: 'Describe your idea to Lathe, or import a Next.js and Tailwind project built with another AI tool.',
                                },
                                {
                                    step: '02',
                                    title: 'Iterate on the canvas',
                                    description: 'Refine it visually: click to select, drag sections, adjust styles or ask the AI. Every change is real code.',
                                },
                                {
                                    step: '03',
                                    title: 'Collaborate and ship',
                                description: 'Invite teammates to the project, then publish in one click.',
                                },
                            ].map((item, index) => (
                                <motion.div
                                    key={item.step}
                                    className="flex flex-col gap-4"
                                    {...getBlurAnimationProps(0.2 + index * 0.1)}
                                >
                                    <span className="text-foreground-tertiary text-sm font-medium">{item.step}</span>
                                    <h3 className="text-xl font-medium">{item.title}</h3>
                                    <p className="text-foreground-secondary text-base text-balance">{item.description}</p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Comparison Section */}
                <section className="w-full bg-black py-32">
                    <div className="mx-auto max-w-6xl px-8">
                        <motion.h2
                            className="text-foreground-secondary mb-6 text-sm font-medium uppercase tracking-wider"
                            {...getBlurAnimationProps()}
                        >
                            Vibe Coding: Solo vs. Team
                        </motion.h2>
                        <motion.p
                            className="mb-16 max-w-3xl text-4xl font-light leading-tight text-balance md:text-5xl"
                            {...getBlurAnimationProps(0.1)}
                        >
                            The difference between prototyping alone and shipping with your team.
                        </motion.p>

                        <motion.div
                            className="grid gap-8 md:grid-cols-2"
                            {...getBlurAnimationProps(0.2)}
                        >
                            {/* Solo Column */}
                            <div className="border-foreground-primary/10 rounded-lg border p-8">
                                <h3 className="text-foreground-tertiary mb-6 text-sm font-medium uppercase tracking-wider">
                                    Solo Vibe Coding
                                </h3>
                                <ul className="space-y-4">
                                    {[
                                        'Generate generic HTML/CSS',
                                        'Share via screenshots',
                                        'Rebuild to use your components',
                                        'Manual handoff process',
                                        'Code needs translation',
                                    ].map((item) => (
                                        <li key={item} className="text-foreground-secondary flex items-start gap-3">
                                            <Icons.CrossCircled className="text-foreground-tertiary mt-0.5 h-5 w-5 flex-shrink-0" />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Team Column */}
                            <div className="border-foreground-primary/30 rounded-lg border bg-gradient-to-b from-white/5 to-transparent p-8">
                                <h3 className="text-foreground-secondary mb-6 text-sm font-medium uppercase tracking-wider">
                                    Team Vibe Coding with Lathe
                                </h3>
                                <ul className="space-y-4">
                                    {[
                                        'Use your real components',
                                        'See every change live',
                                        'AI that follows your brand colours and fonts',
                                        'Invite your team to the project',
                                        'Publish in one click',
                                    ].map((item) => (
                                        <li key={item} className="text-foreground-primary flex items-start gap-3">
                                            <Icons.CheckCircled className="text-teal-500 mt-0.5 h-5 w-5 flex-shrink-0" />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* FAQ Section */}
                <FAQSection title="Frequently asked questions" />

                {/* CTA Section */}
                <CTASection
                    ctaText={`Ready to vibe code\nwith your team?`}
                    buttonText="Start building"
                    href={GET_STARTED_ROUTE}
                />

                <NonProjectSettingsModal />
                <SubscriptionModal />
            </WebsiteLayout>
        </CreateManagerProvider>
    );
}
