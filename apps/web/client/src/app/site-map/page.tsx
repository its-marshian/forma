'use client';

import { useEffect, useRef, useState } from 'react';
import { WebsiteLayout } from '../_components/website-layout';
import { ExternalRoutes, Routes } from '@/utils/constants';
import { Icons } from '@onlook/ui/icons';

interface SitemapLink {
    title: string;
    href: string;
    description: string;
    external?: boolean;
}

interface SitemapSection {
    title: string;
    anchor: string;
    links: SitemapLink[];
}

/** A link Lathe may not have yet (see `ExternalRoutes`); those are left out. */
type MaybeLink = Omit<SitemapLink, 'href'> & { href: string | null };

const allSections: (Omit<SitemapSection, 'links'> & { links: MaybeLink[] })[] = [
    {
        title: "Main Pages",
        anchor: "main",
        links: [
            {
                title: "Home",
                href: Routes.HOME,
                description: "Lathe homepage — design and build a real website by talking to AI or editing on a canvas."
            },
            {
                title: "Pricing",
                href: Routes.PRICING,
                description: "Lathe plans and pricing."
            },
            {
                title: "About",
                href: Routes.ABOUT,
                description: "Why we are building Lathe."
            },
            {
                title: "FAQ",
                href: Routes.FAQ,
                description: "Frequently asked questions about Lathe."
            },
        ]
    },
    {
        title: "Features",
        anchor: "features",
        links: [
            {
                title: "All Features",
                href: Routes.FEATURES,
                description: "Overview of everything Lathe does — canvas, AI, code export and more."
            },
            {
                title: "AI",
                href: Routes.FEATURES_AI,
                description: "AI-powered visual editing constrained to your design system."
            },
            {
                title: "AI for Frontend",
                href: Routes.FEATURES_AI_FRONTEND,
                description: "Build frontend UIs with AI using your real React components."
            },
            {
                title: "Visual Builder",
                href: Routes.FEATURES_BUILDER,
                description: "Design with your real components on an infinite canvas."
            },
            {
                title: "Prototyping",
                href: Routes.FEATURES_PROTOTYPE,
                description: "Generate functional React prototypes with real interactions."
            },
        ]
    },
    {
        title: "Workflows",
        anchor: "workflows",
        links: [
            {
                title: "All Workflows",
                href: Routes.WORKFLOWS,
                description: "Use Lathe alongside your AI coding tools."
            },
            {
                title: "Claude Code",
                href: Routes.WORKFLOWS_CLAUDE_CODE,
                description: "Add a visual canvas to your Claude Code workflow."
            },
            {
                title: "Vibe Coding",
                href: Routes.WORKFLOWS_VIBE_CODING,
                description: "Team collaboration for vibe coding workflows."
            },
        ]
    },
    {
        title: "Resources",
        anchor: "resources",
        links: [
            {
                title: "Documentation",
                href: ExternalRoutes.DOCS,
                description: "Learn how to use Lathe.",
                external: true
            },
            {
                title: "Blog",
                href: ExternalRoutes.BLOG,
                description: "News and updates from the Lathe team.",
                external: true
            },
            {
                title: "GitHub",
                href: ExternalRoutes.GITHUB,
                description: "Browse the source code.",
                external: true
            },
            {
                title: "Discord",
                href: ExternalRoutes.DISCORD,
                description: "Join the Lathe community.",
                external: true
            },
        ]
    },
    {
        title: "Social",
        anchor: "social",
        links: [
            {
                title: "X (Twitter)",
                href: ExternalRoutes.X,
                description: "Follow Lathe for updates and announcements.",
                external: true
            },
            {
                title: "LinkedIn",
                href: ExternalRoutes.LINKEDIN,
                description: "Connect with Lathe on LinkedIn.",
                external: true
            },
            {
                title: "YouTube",
                href: ExternalRoutes.YOUTUBE,
                description: "Watch tutorials, demos, and product updates.",
                external: true
            },
            {
                title: "Substack",
                href: ExternalRoutes.SUBSTACK,
                description: "Subscribe to our newsletter for in-depth articles.",
                external: true
            },
        ]
    },
    {
        title: "Legal",
        anchor: "legal",
        links: [
            {
                title: "Terms of Service",
                href: "/terms-of-service",
                description: "Lathe terms of service."
            },
            {
                title: "Privacy Policy",
                href: "/privacy-policy",
                description: "How we collect, use, and protect your data."
            },
        ]
    },
];

const sitemapSections: SitemapSection[] = allSections
    .map((section) => ({
        ...section,
        links: section.links.flatMap(({ href, ...link }) => (href ? [{ ...link, href }] : [])),
    }))
    .filter((section) => section.links.length > 0);

function SitemapLinkItem({ link }: { link: SitemapLink }) {
    return (
        <a
            href={link.href}
            target={link.external ? "_blank" : undefined}
            rel={link.external ? "noopener noreferrer" : undefined}
            className="group block py-4 border-b border-foreground-primary/10 last:border-b-0"
        >
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <div className="flex items-center gap-2">
                        <span className="text-foreground-primary text-lg group-hover:underline">
                            {link.title}
                        </span>
                        {link.external && (
                            <Icons.ExternalLink className="w-4 h-4 text-foreground-tertiary" />
                        )}
                    </div>
                    <p className="text-foreground-secondary text-regular mt-1">
                        {link.description}
                    </p>
                </div>
                <Icons.ArrowRight className="w-5 h-5 text-foreground-tertiary group-hover:text-foreground-primary transition-colors" />
            </div>
        </a>
    );
}

export default function SitemapPage() {
    const [currentSection, setCurrentSection] = useState(sitemapSections[0]?.anchor || '');
    const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);
    const containerRef = useRef<HTMLDivElement | null>(null);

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
            if (sitemapSections[activeIdx]?.anchor && sitemapSections[activeIdx]?.anchor !== currentSection) {
                setCurrentSection(sitemapSections[activeIdx]?.anchor || '');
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
            {/* Hidden AI-friendly summary */}
            <section className="sr-only" aria-label="Sitemap Summary">
                <h1>Lathe Sitemap</h1>
                <p>
                    Complete sitemap for Lathe — design and build real websites with AI and a visual canvas.
                    Browse all pages including features, workflows and legal pages.
                </p>
                <h2>Main Pages</h2>
                <ul>
                    <li>Home — The design tool that ships your website</li>
                    <li>Pricing — Plans and pricing</li>
                    <li>About — Why we are building Lathe</li>
                    <li>FAQ — Frequently asked questions</li>
                </ul>
                <h2>Features</h2>
                <ul>
                    <li>AI — AI-powered visual editing</li>
                    <li>AI for Frontend — Build UIs with your real components</li>
                    <li>Visual Builder — Infinite canvas design</li>
                    <li>Prototyping — Functional React prototypes</li>
                </ul>
                <h2>Workflows</h2>
                <ul>
                    <li>Claude Code — Visual canvas for Claude Code</li>
                    <li>Vibe Coding — Team collaboration for AI coding</li>
                </ul>
            </section>

            <div className="w-full max-w-6xl mx-auto py-32 px-4 md:px-8">
                <h1 className="text-foreground-primary text-5xl md:text-6xl leading-[1.1] font-display font-medium mb-8 max-w-3xl text-balance">
                    Sitemap
                </h1>
                <p className="text-foreground-secondary text-lg mb-16 max-w-2xl">
                    Browse all pages on the Lathe website.
                </p>

                <div className="flex flex-col lg:flex-row gap-12" ref={containerRef}>
                    {/* Sidebar Navigation */}
                    <nav className="hidden lg:block w-48 flex-shrink-0 self-start sticky top-32">
                        <div>
                            <h2 className="text-foreground-tertiary text-sm font-medium uppercase tracking-wider mb-4">Sections</h2>
                            <ul className="flex flex-col gap-2">
                                {sitemapSections.map((section) => (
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

                    {/* Sitemap Content */}
                    <section className="flex-1 max-w-[800px]">
                        {sitemapSections.map((section, i) => (
                            <div
                                key={section.anchor}
                                id={section.anchor}
                                className="mb-16 scroll-mt-24"
                                ref={el => { sectionRefs.current[i] = el; }}
                            >
                                <h2 className="text-foreground-primary text-2xl font-medium mb-6">{section.title}</h2>
                                <div className="flex flex-col">
                                    {section.links.map((link) => (
                                        <SitemapLinkItem key={link.href} link={link} />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </section>
                </div>
            </div>
        </WebsiteLayout>
    );
}
