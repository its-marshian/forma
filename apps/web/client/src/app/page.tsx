'use client';

import { MotionConfig } from 'motion/react';

import { CreateManagerProvider } from '@/components/store/create';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import { AuthModal } from './_components/auth-modal';
import { Hero } from './_components/hero';
import {
    ClosingCtaSection,
    CodeSection,
    ExamplesSection,
    FeaturesSection,
    HowItWorksSection,
    MarqueeSection,
} from './_components/landing/home-sections';
import { FAQSection } from './_components/landing-page/faq-section';
import { WebsiteLayout } from './_components/website-layout';

export default function Main() {
    return (
        <CreateManagerProvider>
            <MotionConfig reducedMotion="user">
                <WebsiteLayout showFooter={true}>
                    <div id="hero">
                        <Hero />
                    </div>
                    <MarqueeSection />
                    <HowItWorksSection />
                    <FeaturesSection />
                    <CodeSection />
                    <ExamplesSection />
                    <FAQSection />
                    <ClosingCtaSection />
                    <AuthModal />
                    <NonProjectSettingsModal />
                    <SubscriptionModal />
                </WebsiteLayout>
            </MotionConfig>
        </CreateManagerProvider>
    );
}
