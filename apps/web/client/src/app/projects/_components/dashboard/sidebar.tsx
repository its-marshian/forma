'use client';

import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { Routes } from '@/utils/constants';
import { cn } from '@onlook/ui/utils';
import { Clock, FolderOpen, LayoutTemplate, Search, Sparkles, Star, Trash2, Users, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { AccountMenu } from './account-menu';
import { useStarred } from './starred-context';

type NavLabel = 'recents' | 'myProjects' | 'shared' | 'templates' | 'trash';
interface NavItem {
    href: string;
    icon: LucideIcon;
    label: NavLabel;
}

const SECTIONS: { label: 'projects' | 'library'; items: NavItem[] }[] = [
    {
        label: 'projects',
        items: [
            { href: Routes.PROJECTS, icon: Clock, label: 'recents' },
            { href: Routes.PROJECTS_MINE, icon: FolderOpen, label: 'myProjects' },
            { href: Routes.PROJECTS_SHARED, icon: Users, label: 'shared' },
        ],
    },
    {
        label: 'library',
        items: [
            { href: Routes.PROJECTS_TEMPLATES, icon: LayoutTemplate, label: 'templates' },
            { href: Routes.PROJECTS_TRASH, icon: Trash2, label: 'trash' },
        ],
    },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p className="px-2.5 pb-1 pt-3 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-foreground-tertiary">
            {children}
        </p>
    );
}

/** Dashboard sidebar: account, search, grouped navigation, starred projects and the plan card. */
export function DashboardSidebar() {
    const t = useTranslations();
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const query = searchParams.get('q') ?? '';
    const searchRef = useRef<HTMLInputElement>(null);
    const { starred } = useStarred();
    const { data: rows } = api.project.listWithRole.useQuery();
    const starredProjects = (rows ?? []).filter((row) => starred.has(row.project.id)).map((row) => row.project);

    // "/" focuses search, like most file browsers.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            const typing = target?.closest('input, textarea, [contenteditable="true"]');
            if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
                event.preventDefault();
                searchRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const setQuery = (value: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value) {
            params.set('q', value);
        } else {
            params.delete('q');
        }
        const search = params.toString();
        router.replace(`${pathname}${search ? `?${search}` : ''}`, { scroll: false });
    };

    return (
        <aside className="flex h-full w-60 shrink-0 flex-col border-r border-border bg-background-secondary">
            <div className="flex items-center px-2.5 pb-2 pt-3">
                <AccountMenu />
            </div>

            <div className="px-3">
                <label className="group flex h-8 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-mini transition-colors focus-within:border-straw-400/60">
                    <Search className="h-3.5 w-3.5 shrink-0 text-foreground-tertiary" />
                    <input
                        ref={searchRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t(transKeys.dashboard.search)}
                        aria-label={t(transKeys.dashboard.search)}
                        className="min-w-0 flex-1 bg-transparent text-foreground-primary outline-none placeholder:text-foreground-tertiary"
                    />
                    {!query && (
                        <kbd
                            title={t(transKeys.dashboard.searchHint)}
                            className="rounded-sm border border-border px-1 font-mono text-[10px] text-foreground-tertiary"
                        >
                            /
                        </kbd>
                    )}
                </label>
            </div>

            <nav className="flex flex-col px-2 pt-1">
                {SECTIONS.map((section) => (
                    <div key={section.label}>
                        <SectionLabel>{t(transKeys.dashboard.sections[section.label])}</SectionLabel>
                        {section.items.map(({ href, icon: Icon, label }) => {
                            const active = pathname === href;
                            return (
                                <Link
                                    key={href}
                                    href={query ? `${href}?q=${encodeURIComponent(query)}` : href}
                                    aria-current={active ? 'page' : undefined}
                                    className={`text-mini ${cn(
                                        'relative flex h-8 items-center gap-2.5 rounded-md px-2.5 transition-colors',
                                        active
                                            ? 'bg-background-active text-foreground-primary'
                                            : 'text-foreground-secondary hover:bg-background-hover hover:text-foreground-primary',
                                    )}`}
                                >
                                    {active && (
                                        <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-straw-400" />
                                    )}
                                    <Icon className={cn('h-4 w-4', active ? 'text-straw-400' : 'text-foreground-tertiary')} />
                                    {t(transKeys.dashboard.nav[label])}
                                </Link>
                            );
                        })}
                    </div>
                ))}

                <SectionLabel>{t(transKeys.dashboard.nav.starred)}</SectionLabel>
            </nav>

            <div className="min-h-0 flex-1 overflow-y-auto px-2">
                {starredProjects.length === 0 ? (
                    <p className="flex items-center gap-2 px-2.5 py-1 text-micro text-foreground-tertiary">
                        <Star className="h-3.5 w-3.5 shrink-0" />
                        {t(transKeys.dashboard.nav.starredEmpty)}
                    </p>
                ) : (
                    starredProjects.map((project) => (
                        <Link
                            key={project.id}
                            href={`${Routes.PROJECT}/${project.id}`}
                            className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-mini text-foreground-secondary transition-colors hover:bg-background-hover hover:text-foreground-primary"
                        >
                            <Star className="h-3.5 w-3.5 shrink-0 fill-straw-400 text-straw-400" />
                            <span className="truncate">{project.name}</span>
                        </Link>
                    ))
                )}
            </div>

            <Link
                href={Routes.PRICING}
                className="m-3 block rounded-lg border border-border bg-background-tertiary p-3 transition-colors hover:border-border-hover"
            >
                <div className="flex items-center gap-2 text-mini font-medium text-foreground-primary">
                    <span className="bg-temper flex h-5 w-5 items-center justify-center rounded-sm">
                        <Sparkles className="h-3 w-3 text-white" />
                    </span>
                    {t(transKeys.dashboard.plan.title)}
                </div>
                <p className="mt-1.5 text-micro leading-relaxed text-foreground-secondary">
                    {t(transKeys.dashboard.plan.description)}
                </p>
            </Link>
        </aside>
    );
}
