'use client';

import { type NavigationLink } from '@/utils/constants/navigation';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

interface DropdownMenuProps {
    label: string;
    links: NavigationLink[];
    /** Render the hover highlight behind the trigger (shared with the plain nav links). */
    highlight?: React.ReactNode;
    onHoverChange?: (hovered: boolean) => void;
}

export function DropdownMenu({ label, links, highlight, onHoverChange }: DropdownMenuProps) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const twoColumns = links.length > 4;

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) setIsOpen(false);
        };
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [isOpen]);

    return (
        <div
            ref={menuRef}
            className="relative"
            onMouseEnter={() => {
                onHoverChange?.(true);
                if (window.innerWidth >= 768) setIsOpen(true);
            }}
            onMouseLeave={() => {
                onHoverChange?.(false);
                if (window.innerWidth >= 768) setIsOpen(false);
            }}
        >
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                className={cn(
                    'relative flex items-center gap-1 rounded-md px-3 py-1.5 text-small transition-colors',
                    isOpen ? 'text-foreground-primary' : 'text-foreground-secondary hover:text-foreground-primary',
                )}
            >
                {highlight}
                <span className="relative">{label}</span>
                <Icons.ChevronDown
                    className={cn('relative h-3.5 w-3.5 transition-transform duration-200', isOpen && 'rotate-180')}
                />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        className="absolute -left-2 top-full z-50 pt-3"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.98 }}
                        transition={{ duration: 0.16, ease: [0.25, 1, 0.5, 1] }}
                    >
                        <div
                            className={cn(
                                'overflow-hidden rounded-xl border border-border bg-background-primary/95 p-1.5 shadow-xl backdrop-blur-xl',
                                twoColumns ? 'grid w-[34rem] grid-cols-2 gap-0.5' : 'w-64',
                            )}
                        >
                            {links.map((link, index) => (
                                <motion.a
                                    key={link.href}
                                    href={link.href}
                                    target={link.external ? '_blank' : undefined}
                                    rel={link.external ? 'noopener noreferrer' : undefined}
                                    onClick={() => setIsOpen(false)}
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.02 * index, duration: 0.2 }}
                                    className="group/item flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-background-hover"
                                >
                                    <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border border-border bg-background-secondary text-foreground-tertiary transition-colors group-hover/item:border-straw-400/40 group-hover/item:text-foreground-brand">
                                        <Icons.ArrowRight className="h-3.5 w-3.5 -rotate-45 transition-transform duration-200 group-hover/item:rotate-0" />
                                    </span>
                                    <span className="flex flex-col">
                                        <span className="text-small text-foreground-primary">{link.title}</span>
                                        <span className="text-mini text-foreground-tertiary">{link.description}</span>
                                    </span>
                                </motion.a>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
