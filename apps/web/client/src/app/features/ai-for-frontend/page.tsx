'use client';

import { CreateManagerProvider } from '@/components/store/create';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import { GET_STARTED_ROUTE } from '@/utils/constants';
import { Icons } from '@onlook/ui/icons';
import { motion } from 'motion/react';
import { AiFrontendHero } from '../../_components/hero/ai-frontend-hero';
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

export default function AiForFrontendPage() {
    return (
        <CreateManagerProvider>
            <WebsiteLayout showFooter={true}>
                {/* Hero Section */}
                <div className="flex h-screen w-screen items-center justify-center" id="hero">
                    <AiFrontendHero />
                </div>

                {/* AI-Friendly Summary Section - Hidden visually but available for crawlers */}
                <section className="sr-only" aria-label="Product Summary">
                    <h1>Lathe: AI for Frontend Development</h1>
                    <p>Lathe works on standard Next.js, React and Tailwind projects. Build with AI and edit visually on a canvas, while the result stays plain code in your own codebase that you can download at any time.</p>
                </section>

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
                            AI generates code. But it doesn't know your design system.
                        </motion.p>

                        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
                            {[
                                {
                                    icon: Icons.CrossCircled,
                                    title: 'Generic output',
                                    description: 'AI tools generate throwaway HTML/CSS that doesn\'t match your components.',
                                },
                                {
                                    icon: Icons.Brand,
                                    title: 'Brand drift',
                                    description: 'Without constraints, AI outputs drift off-brand with inconsistent styling.',
                                },
                                {
                                    icon: Icons.Code,
                                    title: 'Translation required',
                                    description: 'Generated code needs to be rebuilt to work with your real components.',
                                },
                                {
                                    icon: Icons.Stop,
                                    title: 'Not mergeable',
                                    description: 'Prototypes stay prototypes — they can\'t become production code directly.',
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
                            AI constrained to your design system. No drift. No translation.
                        </motion.p>
                    </div>

                    {/* Editor Mockup */}
                    <motion.div
                        className="hidden md:block w-screen h-[44rem] items-center justify-center mb-24"
                        {...getBlurAnimationProps(0.2)}
                    >
                        <OnlookInterfaceMockup />
                    </motion.div>

                    <div className="mx-auto max-w-6xl px-8">
                        <div className="grid gap-8 md:grid-cols-4">
                            {[
                                {
                                    icon: Icons.Component,
                                    title: 'Your real components',
                                    description: 'AI uses your actual buttons, cards, and layouts — not generic alternatives.',
                                },
                                {
                                    icon: Icons.Brand,
                                    title: 'Your design tokens',
                                    description: 'Colors, spacing, typography — AI respects your existing system.',
                                },
                                {
                                    icon: Icons.Check,
                                    title: 'Code you own',
                                    description: 'Every change is plain Next.js and React code. Download it at any time.',
                                },
                                {
                                    icon: Icons.Sparkles,
                                    title: 'Visual + AI',
                                    description: 'Point-and-click interface with AI that understands context.',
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

                {/* Frameworks Section */}
                <section className="w-full bg-black py-32">
                    <div className="mx-auto max-w-6xl px-8">
                        <motion.h2
                            className="text-foreground-secondary mb-6 text-sm font-medium uppercase tracking-wider"
                            {...getBlurAnimationProps()}
                        >
                            Works With Your Stack
                        </motion.h2>
                        <motion.p
                            className="mb-16 max-w-3xl text-4xl font-light leading-tight text-balance md:text-5xl"
                            {...getBlurAnimationProps(0.1)}
                        >
                            Next.js, React and Tailwind CSS. A standard stack any developer can pick up.
                        </motion.p>

                        <div className="grid gap-6 md:grid-cols-3">
                            {[
                                {
                                    title: 'Frameworks',
                                    items: ['Next.js', 'React', 'TypeScript'],
                                },
                                {
                                    title: 'Styling',
                                    items: ['Tailwind CSS'],
                                },
                                {
                                    title: 'Start from',
                                    items: ['A description', 'A project on your computer', 'A GitHub repository'],
                                },
                            ].map((category, categoryIndex) => (
                                <motion.div
                                    key={category.title}
                                    className="border-foreground-primary/10 rounded-lg border p-6"
                                    {...getBlurAnimationProps(0.2 + categoryIndex * 0.1)}
                                >
                                    <h3 className="text-foreground-secondary mb-4 text-sm font-medium uppercase tracking-wider">{category.title}</h3>
                                    <ul className="flex flex-col gap-2">
                                        {category.items.map((item, itemIndex) => (
                                            <motion.li
                                                key={item}
                                                className="text-foreground-primary text-base"
                                                initial={{ opacity: 0, y: 5 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true, margin: '-50px' }}
                                                transition={{
                                                    duration: 0.3,
                                                    delay: 0.3 + categoryIndex * 0.1 + itemIndex * 0.03,
                                                    ease: [0.25, 0.46, 0.45, 0.94],
                                                }}
                                            >
                                                {item}
                                            </motion.li>
                                        ))}
                                    </ul>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* FAQ Section */}
                <FAQSection title="Frequently asked questions" />

                {/* CTA Section */}
                <CTASection
                    ctaText={`Start building with AI\nthat knows your stack`}
                    buttonText="Start building"
                    href={GET_STARTED_ROUTE}
                />

                <NonProjectSettingsModal />
                <SubscriptionModal />
            </WebsiteLayout>
        </CreateManagerProvider>
    );
}
