'use client';

import { CreateManagerProvider } from '@/components/store/create';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import { GET_STARTED_ROUTE } from '@/utils/constants';
import { AiFeaturesHero } from '../../_components/hero/ai-features-hero';
import { AiBenefitsSection } from '../../_components/landing-page/ai-benefits-section';
import { AiFeaturesGridSection } from '../../_components/landing-page/ai-features-grid-section';
import { AiFeaturesIntroSection } from '../../_components/landing-page/ai-features-intro-section';
import { CTASection } from '../../_components/landing-page/cta-section';
import { FAQSection } from '../../_components/landing-page/faq-section';
import { ResponsiveMockupSection } from '../../_components/landing-page/responsive-mockup-section';
import { WebsiteLayout } from '../../_components/website-layout';

export default function AiFeaturesPage() {
    return (
        <CreateManagerProvider>
            <WebsiteLayout showFooter={true}>
                {/* AI-Friendly Summary Section */}
                <section className="sr-only" aria-label="AI Features Summary">
                    <h1>Lathe AI Website Builder</h1>
                    <p>Describe what you want and Lathe&apos;s AI builds it as real Next.js and React code. Select anything on the page to ask for a change to just that part. Every AI change can be undone in one click.</p>
                </section>

                <div className="flex h-screen w-screen items-center justify-center" id="hero">
                    <AiFeaturesHero />
                </div>
                <ResponsiveMockupSection />
                <AiBenefitsSection />
                <AiFeaturesIntroSection />
                <AiFeaturesGridSection />
                <CTASection
                    ctaText={`Start Building with AI Today`}
                    buttonText="Get Started for Free"
                    href={GET_STARTED_ROUTE}
                />
                <FAQSection />
                <NonProjectSettingsModal />
                <SubscriptionModal />
            </WebsiteLayout>
        </CreateManagerProvider>
    );
}
