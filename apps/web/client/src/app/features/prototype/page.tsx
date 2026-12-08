'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';

import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';

import { CreateManagerProvider } from '@/components/store/create';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import { Routes, GET_STARTED_ROUTE } from '@/utils/constants';
import { ButtonLink } from '../../_components/button-link';
import { UnicornBackground } from '../../_components/hero/unicorn-background';
import { CTASection } from '../../_components/landing-page/cta-section';
import { FAQDropdown } from '../../_components/landing-page/faq-dropdown';
import { ResponsiveMockupSection } from '../../_components/landing-page/responsive-mockup-section';
import { AiChatInteractive } from '../../_components/shared/mockups/ai-chat-interactive';
import { DirectEditingInteractive } from '../../_components/shared/mockups/direct-editing-interactive';
import { TailwindColorEditorMockup } from '../../_components/shared/mockups/tailwind-color-editor';
import { WebsiteLayout } from '../../_components/website-layout';

function PrototypeFeaturesHero() {
    const router = useRouter();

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
                    AI Prototype Generator
                </motion.h1>
                <motion.p
                    className="text-center text-4xl !leading-[1] leading-tight font-light text-balance md:text-6xl"
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
                    style={{ willChange: 'opacity, filter', transform: 'translateZ(0)' }}
                >
                    From Idea to Interactive Prototype in Minutes
                </motion.p>
                <motion.p
                    className="text-foreground-secondary mx-auto max-w-xl text-center text-lg"
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
                    style={{ willChange: 'opacity, filter', transform: 'translateZ(0)' }}
                >
                    Lathe's AI builds working Next.js and React prototypes, not static mockups.
                        Describe your idea, refine it by clicking on it, and share it at a live address.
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

function PrototypeBenefitsSection() {
    return (
        <div className="mx-auto w-full max-w-6xl px-8 py-32 lg:py-64">
            <div className="space-y-24">
                <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
                    <div className="order-2 flex flex-col lg:order-1">
                        <h2 className="text-foreground-secondary mb-4 text-sm font-medium tracking-wider uppercase">
                            AI-Powered Rapid Prototyping Tool
                        </h2>
                        <p className="text-foreground-primary mb-6 text-2xl font-light md:text-4xl">
                            Generate Functional Prototypes - Beyond Clickable Layers
                        </p>
                        <p className="text-foreground-secondary text-regular mb-8 max-w-xl text-balance">
                            Unlike traditional prototyping tools that create static mockups,
                                Lathe builds a real, interactive Next.js and React app from your
                                description. Go beyond clickable wireframes.
                        </p>
                    </div>
                    <div className="order-1 lg:order-2">
                        <AiChatInteractive />
                    </div>
                </div>

                <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
                    <div className="order-2 flex flex-col lg:order-1">
                        <h2 className="text-foreground-secondary mb-4 text-sm font-medium tracking-wider uppercase">
                            Design to Code Tool for Product Teams
                        </h2>
                        <p className="text-foreground-primary mb-6 text-2xl font-light md:text-4xl">
                            Turn Designs into Working Code Instantly
                        </p>
                        <p className="text-foreground-secondary text-regular mb-8 max-w-xl text-balance">
                            Attach a screenshot or sketch to your message and the AI builds it as
                                React components with responsive layouts. Bridge the gap between
                                design and development.
                        </p>
                    </div>
                    <div className="order-1 lg:order-2">
                        <DirectEditingInteractive />
                    </div>
                </div>

                <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
                    <div className="order-2 flex flex-col lg:order-1">
                        <h2 className="text-foreground-secondary mb-4 text-sm font-medium tracking-wider uppercase">
                            Product Prototype Testing Platform
                        </h2>
                        <p className="text-foreground-primary mb-6 text-2xl font-light md:text-4xl">
                            Test Ideas While Building the Full Product
                        </p>
                        <p className="text-foreground-secondary text-regular mb-8 max-w-xl text-balance">
                            Deploy your AI-generated prototypes instantly to gather real user
                            feedback. Share functional prototypes with stakeholders, run usability
                            tests, and validate product concepts with working applications that feel
                            like the real thing.
                        </p>
                    </div>
                    <div className="order-1 h-100 w-full rounded-lg lg:order-2">
                        <TailwindColorEditorMockup />
                    </div>
                </div>
            </div>
        </div>
    );
}

function PrototypeFeaturesGridSection() {
    return (
        <div className="mx-auto w-full max-w-6xl px-8 py-32">
            <div className="grid grid-cols-1 gap-x-16 gap-y-20 md:grid-cols-3">
                <div>
                    <h2 className="text-foreground-secondary text-small mb-4 tracking-wider uppercase">
                        AI Prototype Generation
                    </h2>
                    <p className="text-foreground-primary mb-6 text-lg font-light text-balance md:text-xl">
                        Natural language to functional prototypes
                    </p>
                    <p className="text-foreground-secondary text-regular leading-relaxed text-balance">
                        Describe your product idea in natural language and watch AI generate a fully
                        functional prototype with proper React architecture, state management, and
                        responsive design.
                    </p>
                </div>

                <div>
                    <h2 className="text-foreground-secondary text-small mb-4 tracking-wider uppercase">
                        Interactive Components
                    </h2>
                    <p className="text-foreground-primary mb-6 text-lg font-light text-balance md:text-xl">
                        Working features, not static mockups
                    </p>
                    <p className="text-foreground-secondary text-regular leading-relaxed text-balance">
                        Create prototypes with working forms, navigation, data visualization, and
                        user interactions—not just static screens linked together.
                    </p>
                </div>

                <div>
                    <h2 className="text-foreground-secondary text-small mb-4 tracking-wider uppercase">
                        Real-Time Collaboration (planned)
                    </h2>
                    <p className="text-foreground-primary mb-6 text-lg font-light text-balance md:text-xl">
                        Team feedback and iteration
                    </p>
                    <p className="text-foreground-secondary text-regular leading-relaxed text-balance">
                        Share prototypes instantly with your team for feedback, comments, and
                        collaborative editing in real-time.
                    </p>
                </div>

                <div>
                    <h2 className="text-foreground-secondary text-small mb-4 tracking-wider uppercase">
                        Picture to React
                    </h2>
                    <p className="text-foreground-primary mb-6 text-lg font-light text-balance md:text-xl">
                        Design to production-ready code
                    </p>
                    <p className="text-foreground-secondary text-regular leading-relaxed text-balance">
                        Attach a screenshot or sketch and the AI builds it as React code
                                with Tailwind styling.
                    </p>
                </div>

                <div>
                    <h2 className="text-foreground-secondary text-small mb-4 tracking-wider uppercase">
                        One-Click Deployment
                    </h2>
                    <p className="text-foreground-primary mb-6 text-lg font-light text-balance md:text-xl">
                        Instant live prototypes
                    </p>
                    <p className="text-foreground-secondary text-regular leading-relaxed text-balance">
                        Deploy your prototypes to live URLs instantly for user testing, stakeholder
                        reviews, and product validation without any setup.
                    </p>
                </div>

                <div>
                    <h2 className="text-foreground-secondary text-small mb-4 tracking-wider uppercase">
                        Version History
                    </h2>
                    <p className="text-foreground-primary mb-6 text-lg font-light text-balance md:text-xl">
                        Complete prototype evolution tracking
                    </p>
                    <p className="text-foreground-secondary text-regular leading-relaxed text-balance">
                        Track prototype iterations with automatic versioning, rollback to previous
                        versions, and maintain a complete history of your product evolution.
                    </p>
                </div>
            </div>
        </div>
    );
}

const prototypeFaqs = [
    {
        question: 'What makes Lathe different from other prototyping tools?',
        answer: 'A Lathe prototype is a working Next.js and React app, not a clickable mockup, so it can grow into the real product instead of being rebuilt.',
    },
    {
        question: 'How quickly can I create a prototype?',
        answer: 'Describe your idea in a sentence or two and Lathe builds a first version in minutes. Then refine it by clicking on it or asking the AI.',
    },
    {
        question: 'Can I share my prototype?',
        answer: 'Yes. Publish it in one click to a live address you can send to anyone.',
    },
    {
        question: 'Can I use the code in production?',
        answer: 'Yes. It is standard Next.js, React and Tailwind code. Download it at any time or keep building in Lathe.',
    },
];

function PrototypeFAQSection() {
    return (
        <div className="bg-background-onlook/80 w-full px-8 py-48" id="faq">
            <div className="mx-auto flex max-w-6xl flex-col items-start gap-24 md:flex-row md:gap-12">
                <div className="flex flex-1 flex-col items-start">
                    <h3 className="text-foreground-primary mt-4 mb-12 max-w-3xl text-5xl leading-[1.1] font-light text-balance md:text-6xl">
                        Frequently
                        <br />
                        asked questions
                    </h3>
                    <ButtonLink
                        href={Routes.FAQ}
                        rightIcon={<Icons.ArrowRight className="h-5 w-5" />}
                    >
                        Read our FAQs
                    </ButtonLink>
                </div>
                <div className="flex flex-1 flex-col gap-6">
                    <FAQDropdown faqs={prototypeFaqs} />
                </div>
            </div>
        </div>
    );
}

export default function PrototypeFeaturesPage() {
    return (
        <CreateManagerProvider>
            <WebsiteLayout showFooter={true}>
                {/* AI-Friendly Summary Section */}
                <section className="sr-only" aria-label="AI Prototype Generator Summary">
                    <h1>Lathe: Prototypes That Are Real Code</h1>
                    <p>Describe an idea and Lathe builds a working Next.js and React prototype. Share it at a live address, keep refining it, and keep the code when it becomes the product.</p>
                </section>

                <div className="flex h-screen w-screen items-center justify-center" id="hero">
                    <PrototypeFeaturesHero />
                </div>
                <ResponsiveMockupSection />
                <PrototypeBenefitsSection />
                <div className="mx-auto w-full max-w-6xl px-8 py-32 text-center">
                    <div className="mx-auto max-w-3xl">
                        <h2 className="text-foreground-secondary mb-6 text-sm font-medium tracking-wider uppercase">
                            Complete Rapid Prototyping Solution
                        </h2>
                        <p className="text-foreground-primary mb-8 text-2xl leading-[1.1] font-light text-balance md:text-5xl">
                            All the Features you need to Build and Scale
                        </p>
                        <p className="text-foreground-secondary mx-auto max-w-xl text-lg text-balance">
                            Everything You Need for Fast Product Validation. Generate, test, and
                            iterate on product ideas with AI-powered prototyping tools. Create
                            functional React prototypes that help you validate concepts, gather
                            feedback, and make data-driven product decisions faster than ever.
                        </p>
                    </div>
                </div>
                <PrototypeFeaturesGridSection />
                <CTASection
                    ctaText={`Build your prototype\nwith Lathe today`}
                    buttonText="Start building"
                    href={GET_STARTED_ROUTE}
                />
                <PrototypeFAQSection />
                <NonProjectSettingsModal />
                <SubscriptionModal />
            </WebsiteLayout>
        </CreateManagerProvider>
    );
}
