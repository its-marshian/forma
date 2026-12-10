'use client';

import { useEffect, useRef, useState } from 'react';
import { FAQDropdown } from '../_components/landing-page/faq-dropdown';
import { CTASection } from '../_components/landing-page/cta-section';
import { WebsiteLayout } from '../_components/website-layout';
import { GET_STARTED_ROUTE } from '@/utils/constants';

const faqSections = [
    {
        title: "About Lathe",
        anchor: "about-lathe",
        faqs: [
            {
                question: "What is Lathe?",
                answer: "Lathe builds a real website from a description of your business. You change anything by clicking on it or asking the AI in plain words, then publish it in one click. Every design is real Next.js and React code, so there is nothing to hand off or rebuild later."
            },
            {
                question: "Who is Lathe for?",
                answer: "People who need a website but have never built one: small businesses, clubs, freelancers and founders. It also suits designers and developers who want a visual canvas on top of a real codebase."
            },
            {
                question: "How is Lathe different from website builders?",
                answer: "Template builders keep your site inside their platform. Lathe saves every change as standard Next.js and React code that you own and can download, so a developer can pick it up later without starting again."
            },
            {
                question: "How is Lathe different from AI code generators?",
                answer: "You don't have to read or write code. You see your site while it changes, click anything to edit it directly, and undo any AI change in one click."
            },
        ]
    },
    {
        title: "Building your site",
        anchor: "building",
        faqs: [
            {
                question: "How do I start?",
                answer: "Describe your business or idea in a sentence or two, and add a picture if you have one. Lathe builds a first version of the site, with phone and desktop screens side by side."
            },
            {
                question: "How do I change things?",
                answer: "Click anything on the page to select it, then change its text, colours, size, spacing, images or links in the side panel. Double-click text to type on the page. Or ask the AI, for example \"make the header blue\" or \"add a pricing section\"."
            },
            {
                question: "Can I undo changes?",
                answer: "Yes. Every AI change has an \"Undo this change\" button, and History lets you go back to any earlier version of the site."
            },
            {
                question: "Does my site work on phones?",
                answer: "Yes. Lathe shows a phone screen next to the desktop one and checks the phone layout for problems automatically. \"Fix it\" asks the AI to fix what it found."
            },
            {
                question: "Can I add ready-made sections?",
                answer: "Yes. Drag sections such as testimonials, FAQ or a contact form onto the page from the side panel, then edit them like anything else."
            },
        ]
    },
    {
        title: "Publishing",
        anchor: "publishing",
        faqs: [
            {
                question: "How do I put my site online?",
                answer: "Press Publish. Your site goes online at a Lathe address in one click, and you can publish again whenever you make changes."
            },
            {
                question: "Can I use my own domain?",
                answer: "Yes, with the Pro plan. Buy a domain from any provider, enter it in the custom domain wizard, add the records it shows to your provider's DNS settings, then verify."
            },
            {
                question: "Will people find my site on Google?",
                answer: "Search & sharing lets you set the title, description and picture people see on Google and when your link is shared."
            },
            {
                question: "Do contact forms work?",
                answer: "Yes. Messages sent through a contact form on your published site are emailed to you."
            },
        ]
    },
    {
        title: "Code and teams",
        anchor: "code",
        faqs: [
            {
                question: "Who owns the code?",
                answer: "You do. Download your project at any time as a standard Next.js app and host it wherever you like."
            },
            {
                question: "What technology does Lathe use?",
                answer: "Next.js, React and Tailwind CSS. Turn on Advanced to see layers, styles in CSS terms, the code editor and the terminal."
            },
            {
                question: "Can I import an existing project?",
                answer: "Yes. Import a Next.js project that uses Tailwind CSS from your computer or from GitHub."
            },
            {
                question: "Can my team work on the same site?",
                answer: "Yes. Invite people to your project and build it together."
            },
        ]
    },
    {
        title: "Pricing and company",
        anchor: "company",
        faqs: [
            {
                question: "How much does Lathe cost?",
                answer: "Lathe is a paid service. See the pricing page for plans and what each one includes."
            },
            {
                question: "Is Lathe built on open-source software?",
                answer: "Yes. Lathe is built on Onlook, an open-source visual editor released under the Apache 2.0 licence, and has been substantially changed since."
            },
            {
                question: "How do I contact you?",
                answer: "Use the help button in the editor, or email us from the Contact link at the bottom of this page."
            },
        ]
    },
];

// Generate JSON-LD for all FAQs
const generateFAQJsonLd = () => {
    const allFaqs = faqSections.flatMap(section =>
        section.faqs.map(faq => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: typeof faq.answer === 'string' ? faq.answer : faq.question, // Fallback for JSX answers
            },
        }))
    );

    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: allFaqs,
    };
};

export default function FAQPage() {
    const [currentSection, setCurrentSection] = useState(faqSections[0]?.anchor || '');
    const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);
    const faqContainerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const handleScroll = () => {
            const offset = 120;
            let activeIdx = 0;
            for (let i = 0; i < sectionRefs.current.length; i++) {
                const ref = sectionRefs.current[i];
                if (ref) {
                    const top = ref.getBoundingClientRect().top;
                    if (top <= offset) {
                        activeIdx = i;
                    }
                }
            }
            if (faqSections[activeIdx]?.anchor && faqSections[activeIdx]?.anchor !== currentSection) {
                setCurrentSection(faqSections[activeIdx]?.anchor || '');
            }
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();
        return () => window.removeEventListener('scroll', handleScroll);
    }, [currentSection]);

    const scrollToSection = (anchor: string) => {
        const element = document.getElementById(anchor);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    return (
        <WebsiteLayout showFooter={true}>
            {/* JSON-LD Structured Data */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(generateFAQJsonLd()) }}
            />

            {/* Hidden AI-friendly summary */}
            <section className="sr-only" aria-label="FAQ Summary">
                <h1>Lathe Frequently Asked Questions</h1>
                <p>
                    Lathe builds a real website from a description of your business. Change anything by
                    clicking on it or asking the AI, check it on a phone, and publish it in one click. Every
                    design is real Next.js, React and Tailwind code that you own.
                </p>
            </section>

            <div className="w-full max-w-6xl mx-auto py-32 px-4 md:px-8">
                <h1 className="text-foreground-primary text-5xl md:text-6xl leading-[1.1] font-display font-medium mb-8 max-w-3xl text-balance">
                    Frequently Asked Questions
                </h1>
                <p className="text-foreground-secondary text-lg mb-16 max-w-2xl">
                    Everything you need to know about building and publishing your site with Lathe.
                </p>

                <div className="flex flex-col lg:flex-row gap-12" ref={faqContainerRef}>
                    {/* Sidebar Navigation */}
                    <nav className="hidden lg:block w-48 flex-shrink-0 self-start sticky top-32">
                        <div>
                            <h2 className="text-foreground-tertiary text-sm font-medium uppercase tracking-wider mb-4">Topics</h2>
                            <ul className="flex flex-col gap-2">
                                {faqSections.map((section) => (
                                    <li key={section.anchor}>
                                        <button
                                            onClick={() => scrollToSection(section.anchor)}
                                            className={`text-left text-sm transition-colors ${
                                                currentSection === section.anchor
                                                    ? 'text-foreground-primary'
                                                    : 'text-foreground-tertiary hover:text-foreground-secondary'
                                            }`}
                                        >
                                            {section.title}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </nav>

                    {/* FAQ Content */}
                    <section className="flex-1 max-w-[800px]">
                        {faqSections.map((section, i) => (
                            <div
                                key={section.anchor}
                                id={section.anchor}
                                className="mb-16 scroll-mt-24"
                                ref={el => { sectionRefs.current[i] = el; }}
                            >
                                <h2 className="text-foreground-primary text-2xl font-medium mb-6">{section.title}</h2>
                                <FAQDropdown faqs={section.faqs} />
                            </div>
                        ))}
                    </section>
                </div>
            </div>

            <CTASection
                ctaText={`Still have questions?`}
                buttonText="Start building"
                href={GET_STARTED_ROUTE}
            />
        </WebsiteLayout>
    );
}