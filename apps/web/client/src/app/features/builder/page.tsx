'use client';

import { CreateManagerProvider } from '@/components/store/create';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import { GET_STARTED_ROUTE } from '@/utils/constants';
import { BuilderFeaturesHero } from '../../_components/hero/builder-features-hero';
import { BuilderBenefitsSection } from '../../_components/landing-page/builder-benefits-section';
import { CTASection } from '../../_components/landing-page/cta-section';
import { FAQSection } from '../../_components/landing-page/faq-section';
import { BuilderFeaturesGridSection } from '../../_components/landing-page/builder-features-grid-section';
import { BuilderFeaturesIntroSection } from '../../_components/landing-page/builder-features-intro-section';
import { ResponsiveMockupSection } from '../../_components/landing-page/responsive-mockup-section';
import { WebsiteLayout } from '../../_components/website-layout';

export default function BuilderFeaturesPage() {
    return (
        <CreateManagerProvider>
            <WebsiteLayout showFooter={true}>
                {/* AI-Friendly Summary Section */}
                <section className="sr-only" aria-label="Visual Builder Summary">
                    <h1>Lathe Visual Builder</h1>
                    <p>Edit your site visually: click to select anything, type on the page, drag ready-made sections into place and set your brand colours and fonts once. Every change is saved as real React code.</p>
                </section>

                <div className="w-screen h-screen flex items-center justify-center" id="hero">
                    <BuilderFeaturesHero />
                </div>
                <ResponsiveMockupSection />
                <BuilderBenefitsSection />
                <BuilderFeaturesIntroSection />
                <BuilderFeaturesGridSection />
                <CTASection
                    ctaText={`Build your site\nwith Lathe today`}
                    buttonText="Start building"
                    href={GET_STARTED_ROUTE}
                />
                <FAQSection />
                <NonProjectSettingsModal />
                <SubscriptionModal />
            </WebsiteLayout>
        </CreateManagerProvider>
    );
}
