'use client';

import { LatheWordmark } from '@/components/brand/lathe-wordmark';
import { Routes } from '@/utils/constants';
import { PRODUCT_LINKS } from '@/utils/constants/navigation';
import { cn } from '@onlook/ui/utils';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { DropdownMenu } from './mega-menu';
import { MobileMenu } from './mobile-menu';
import { AuthButton } from './user';

const LINKS = [
    { label: 'Pricing', href: Routes.PRICING },
    { label: 'FAQ', href: Routes.FAQ },
    { label: 'About', href: Routes.ABOUT },
];

/**
 * Marketing nav. Transparent over the hero; once the page scrolls it tucks into a floating,
 * frosted bar. A highlight slides between links on hover.
 */
export const TopBar = () => {
    const currentPath = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [hovered, setHovered] = useState<string | null>(null);
    const { scrollY } = useScroll();

    useMotionValueEvent(scrollY, 'change', (value) => setScrolled(value > 24));

    const highlight = (key: string) =>
        hovered === key ? (
            <motion.span
                layoutId="nav-hover"
                className="absolute inset-0 rounded-md bg-foreground-primary/[0.06]"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            />
        ) : null;

    return (
        <div className="px-3 pt-3">
            <motion.nav
                className={cn(
                    'mx-auto flex h-12 items-center justify-between rounded-xl border px-3 text-small transition-[max-width,background-color,border-color,box-shadow] duration-500 ease-soft select-none',
                    scrolled
                        ? 'max-w-5xl border-border bg-background-primary/85 shadow-lg backdrop-blur-xl'
                        : 'max-w-6xl border-transparent bg-transparent',
                )}
                initial={{ y: -16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
            >
                <div className="flex items-center gap-6">
                    <a href={Routes.HOME} className="py-2 pr-1 transition-opacity hover:opacity-80" aria-label="Lathe home">
                        <LatheWordmark />
                    </a>
                    <div className="hidden items-center md:flex" onMouseLeave={() => setHovered(null)}>
                        <DropdownMenu
                            label="Product"
                            links={PRODUCT_LINKS}
                            highlight={highlight('product')}
                            onHoverChange={(isHovered) => isHovered && setHovered('product')}
                        />
                        {LINKS.map((link) => (
                            <a
                                key={link.href}
                                href={link.href}
                                onMouseEnter={() => setHovered(link.href)}
                                className={cn(
                                    'relative rounded-md px-3 py-1.5 transition-colors',
                                    currentPath === link.href
                                        ? 'text-foreground-primary'
                                        : 'text-foreground-secondary hover:text-foreground-primary',
                                )}
                            >
                                {highlight(link.href)}
                                <span className="relative">{link.label}</span>
                            </a>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <div className="hidden md:block">
                        <AuthButton />
                    </div>
                    <MobileMenu isOpen={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen} />
                </div>
            </motion.nav>
        </div>
    );
};
