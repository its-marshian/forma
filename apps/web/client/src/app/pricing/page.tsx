'use client';

import { CONTACT_EMAIL } from '@onlook/constants';
import { Button } from '@onlook/ui/button';
import { Icons, type IconProps } from '@onlook/ui/icons';
import { AuthModal } from '../_components/auth-modal';
import { CTASection } from '../_components/landing-page/cta-section';
import { WebsiteLayout } from '../_components/website-layout';
import { FAQSection } from '../_components/landing-page/faq-section';
import { GET_STARTED_ROUTE } from '@/utils/constants';

const HIGHLIGHTED_FEATURES = [
    {
        icon: 'FilePlus',
        title: 'Project Templates',
        description: 'Save and reuse your projects as templates across your team',
    },
    {
        icon: 'Branch',
        title: 'Branching & Version Control',
        description: 'Create and manage branches for your projects with full version history',
    },
    {
        icon: 'Component',
        title: 'Your Real Design system',
        description: 'Import your own Next.js project and keep building with its real components',
    },
    {
        icon: 'Brand',
        title: 'Theming & Branding',
        description: 'Centralized design tokens, color palettes, and typography management',
    },
    {
        icon: 'Layers',
        title: 'Built like a design tool',
        description: 'Navigate your React component tree with precise control over every element',
    },
    {
        icon: 'Sparkles',
        title: 'AI that builds with you',
        description: 'Describe a page or a change and the AI writes it into your project',
    },
    {
        icon: 'GitHubLogo',
        title: 'Push to GitHub',
        description: 'Send your project to a GitHub repository you choose',
    },
    {
        icon: 'Download',
        title: 'Your code, always',
        description: 'Every project is a real Next.js app, ready to export',
    },
];

const ENTERPRISE_FEATURES = [
    'Unlimited projects',
    'Shared projects for your team',
    'Early access to new features',
    'Priority support by email',
];

export default function PricingPage() {
    const handleContactUs = () => {
        const subject = encodeURIComponent('[Team Inquiry]: Getting Started with Lathe');
        const body = encodeURIComponent(`Hi Lathe team,

I'm interested in setting up Lathe for our team.

Looking forward to hearing from you.

Best regards,
[Your name]`);

        window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    };

    return (
        <WebsiteLayout showFooter={true}>
            <div className="w-full max-w-6xl mx-auto flex flex-col items-center px-8">
                <div className="text-left mb-12 mt-24 w-full">
                    <h1 className="text-foreground-primary text-5xl font-display font-medium mb-4">Pricing</h1>
                    <p className="text-muted-foreground text-regular">Real websites, built with AI, owned by you</p>
                </div>

                {/* Enterprise Section */}
                <div className="w-full max-w-6xl mx-auto">
                    <div className="border border-border-primary rounded-lg p-8 sm:p-12">
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
                            <div className="text-left">
                                <h2 className="text-3xl sm:text-4xl font-display font-medium text-foreground mb-3">For Teams</h2>
                                <p className="text-regular text-foreground-secondary">Custom pricing tailored to your team's needs</p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-4 lg:flex-shrink-0 w-full sm:w-auto">
                                <Button
                                    className="w-full sm:w-auto sm:min-w-[180px]"
                                    onClick={handleContactUs}
                                    variant="outline"
                                    size="lg"
                                >
                                    Contact us
                                </Button>
                                <Button
                                    className="w-full sm:w-auto sm:min-w-[180px]"
                                    size="lg"
                                    asChild
                                >
                                    <a href={GET_STARTED_ROUTE}>
                                        Start building
                                    </a>
                                </Button>
                            </div>
                        </div>

                        <div className="border-t border-border-primary my-8" />

                        {/* Highlighted Features */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 mb-8">
                            {HIGHLIGHTED_FEATURES.map((feature) => {
                                const IconComponent = Icons[feature.icon as keyof typeof Icons] as React.FC<IconProps>;
                                return (
                                    <div
                                        key={feature.title}
                                        className="flex items-start gap-4 p-0 rounded-lg"
                                    >
                                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-foreground-onlook/10 flex items-center justify-center">
                                            <IconComponent className="w-5 h-5 text-foreground-onlook" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <h3 className="text-base font-medium text-foreground">
                                                {feature.title}
                                            </h3>
                                            <p className="text-sm text-foreground-secondary text-balance">
                                                {feature.description}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="border-t border-border-primary my-8" />

                        {/* Standard Features */}
                        <h3 className="text-title3 font-light text-foreground mb-4">And more...</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 max-w-2xl mx-auto">
                            {ENTERPRISE_FEATURES.map((feature) => (
                                <div
                                    key={feature}
                                    className="flex items-center gap-3 text-base text-foreground-secondary"
                                >
                                    <Icons.CheckCircled className="w-5 h-5 text-foreground-onlook flex-shrink-0" />
                                    <span>{feature}</span>
                                </div>
                            ))}
                        </div>

                        <div className="border-t border-border-primary my-8" />
                        <p className="text-small text-muted-foreground max-w-2xl text-balance">
                            Team plans are set up by hand while Lathe is new. Contact us and we&apos;ll get your team started.
                        </p>
                    </div>
                </div>
            </div>
            <div className="w-full mx-auto flex flex-col items-center mt-16 sm:mt-20 lg:mt-28">
                <FAQSection />
            </div>
            <div className="w-full max-w-6xl mx-auto flex flex-col items-center">
                <div className="mt-16 w-full">
                    <CTASection href={GET_STARTED_ROUTE} />
                </div>
            </div>
            <AuthModal />
        </WebsiteLayout>
    );
}
