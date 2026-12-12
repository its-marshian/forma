'use client';

import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { Routes } from '@/utils/constants';
import { Tags } from '@onlook/constants';
import type { Project } from '@onlook/models';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@onlook/ui/dropdown-menu';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { timeAgo } from '@onlook/utility';
import { ArrowUpDown, ChevronDown, FolderOpen, LayoutGrid, List, SearchX, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { SettingsDropdown } from '../settings';
import { CreateActions } from './create-actions';
import { NewProjectTile, ProjectTile, StarButton, ThumbnailPlaceholder, usePreviewUrl } from './project-tile';

type SortKey = 'edited' | 'name' | 'created';
type ViewMode = 'grid' | 'list';
const VIEW_KEY = 'lathe_dashboard_view';
const SORT_KEY = 'lathe_dashboard_sort';

/** All of the user's projects with their role, for the dashboard pages. */
export function useDashboardProjects() {
    const { data, isLoading, refetch } = api.project.listWithRole.useQuery();
    const rows = data ?? [];
    return {
        isLoading,
        refetch: () => void refetch(),
        all: rows.filter((row) => !row.project.metadata.tags.includes(Tags.TEMPLATE)),
        templates: rows.filter((row) => row.project.metadata.tags.includes(Tags.TEMPLATE)),
    };
}

function usePersistentState<T extends string>(key: string, initial: T, allowed: readonly T[]) {
    const [value, setValue] = useState<T>(initial);
    useEffect(() => {
        const saved = window.localStorage.getItem(key);
        if (saved && (allowed as readonly string[]).includes(saved)) setValue(saved as T);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    const update = (next: T) => {
        setValue(next);
        window.localStorage.setItem(key, next);
    };
    return [value, update] as const;
}

export interface BrowserTab {
    id: string;
    label: string;
}

interface ProjectBrowserProps {
    title: string;
    /** One line under the title saying what the page lists. */
    description?: string;
    projects: Project[];
    /** Show a "New web app" tile first in the grid. */
    showNewTile?: boolean;
    isLoading: boolean;
    refetch: () => void;
    tabs?: BrowserTab[];
    activeTab?: string;
    onTabChange?: (id: string) => void;
    /** Shown when the page has no projects at all (not just no search matches). */
    emptyState?: ReactNode;
}

/** Page body shared by every dashboard page: title, create buttons, tabs, sort, grid/list of projects. */
export function ProjectBrowser({
    title,
    description,
    projects,
    showNewTile = false,
    isLoading,
    refetch,
    tabs,
    activeTab,
    onTabChange,
    emptyState,
}: ProjectBrowserProps) {
    const t = useTranslations();
    const query = (useSearchParams().get('q') ?? '').trim();
    const [view, setView] = usePersistentState<ViewMode>(VIEW_KEY, 'grid', ['grid', 'list']);
    const [sort, setSort] = usePersistentState<SortKey>(SORT_KEY, 'edited', ['edited', 'name', 'created']);

    const visible = useMemo(() => {
        const needle = query.toLowerCase();
        const matches = needle ? projects.filter((p) => p.name.toLowerCase().includes(needle)) : projects;
        return [...matches].sort((a, b) => {
            if (sort === 'name') return a.name.localeCompare(b.name);
            const key = sort === 'created' ? 'createdAt' : 'updatedAt';
            return new Date(b.metadata[key]).getTime() - new Date(a.metadata[key]).getTime();
        });
    }, [projects, query, sort]);

    const sortLabels: Record<SortKey, string> = {
        edited: t(transKeys.dashboard.toolbar.sortEdited),
        name: t(transKeys.dashboard.toolbar.sortName),
        created: t(transKeys.dashboard.toolbar.sortCreated),
    };

    return (
        <div className="flex h-full min-w-0 flex-1 flex-col">
            <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 px-8 pb-5 pt-7">
                <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                        <h1 className="font-display text-large font-semibold text-foreground-primary">{title}</h1>
                        {!isLoading && (
                            <span className="font-mono text-micro text-foreground-tertiary">
                                {t(transKeys.dashboard.count, { count: projects.length })}
                            </span>
                        )}
                    </div>
                    {description && <p className="mt-0.5 text-mini text-foreground-secondary">{description}</p>}
                </div>
                <CreateActions />
            </header>

            <div className="mx-8 mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border">
                <div className="-mb-px flex items-center gap-4" role={tabs ? 'tablist' : undefined}>
                    {tabs?.map((tab) => (
                        <button
                            key={tab.id}
                            role="tab"
                            aria-selected={tab.id === activeTab}
                            onClick={() => onTabChange?.(tab.id)}
                            className={`text-mini ${cn(
                                'whitespace-nowrap border-b-2 py-2 font-medium transition-colors',
                                tab.id === activeTab
                                    ? 'border-straw-400 text-foreground-primary'
                                    : 'border-transparent text-foreground-tertiary hover:text-foreground-primary',
                            )}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-2 pb-2">
                    <DropdownMenu>
                        <DropdownMenuTrigger className="flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-mini text-foreground-secondary transition-colors hover:bg-background-hover hover:text-foreground-primary">
                            <ArrowUpDown className="h-3 w-3" />
                            {sortLabels[sort]}
                            <ChevronDown className="h-3 w-3" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuRadioGroup value={sort} onValueChange={(value) => setSort(value as SortKey)}>
                                {(Object.keys(sortLabels) as SortKey[]).map((key) => (
                                    <DropdownMenuRadioItem key={key} value={key}>
                                        {sortLabels[key]}
                                    </DropdownMenuRadioItem>
                                ))}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <div className="flex items-center rounded-md border border-border p-0.5">
                        {(['grid', 'list'] as const).map((mode) => {
                            const Icon = mode === 'grid' ? LayoutGrid : List;
                            const label =
                                mode === 'grid' ? t(transKeys.dashboard.toolbar.grid) : t(transKeys.dashboard.toolbar.list);
                            return (
                                <button
                                    key={mode}
                                    onClick={() => setView(mode)}
                                    aria-label={label}
                                    aria-pressed={view === mode}
                                    className={cn(
                                        'flex h-6 w-6 items-center justify-center rounded-sm transition-colors',
                                        view === mode
                                            ? 'bg-background-active text-foreground-primary'
                                            : 'text-foreground-tertiary hover:text-foreground-primary',
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-10">
                {isLoading ? (
                    <div className="flex h-60 items-center justify-center">
                        <Icons.LoadingSpinner className="h-6 w-6 animate-spin text-foreground-tertiary" />
                    </div>
                ) : visible.length === 0 && !(showNewTile && !query && view === 'grid') ? (
                    <div className="flex h-72 flex-col items-center justify-center gap-2 text-center">
                        {query ? (
                            <EmptyState icon={SearchX} title={t(transKeys.dashboard.empty.noMatches, { query })} />
                        ) : (
                            emptyState
                        )}
                    </div>
                ) : view === 'grid' ? (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
                        {showNewTile && !query && <NewProjectTile />}
                        {visible.map((project) => (
                            <ProjectTile key={project.id} project={project} refetch={refetch} />
                        ))}
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-lg border border-border">
                        <div className="grid grid-cols-[1fr_140px_140px_72px] gap-4 border-b border-border bg-background-secondary px-4 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-foreground-tertiary">
                            <span>{t(transKeys.dashboard.columns.name)}</span>
                            <span>{t(transKeys.dashboard.columns.edited)}</span>
                            <span>{t(transKeys.dashboard.columns.created)}</span>
                            <span />
                        </div>
                        {visible.map((project) => (
                            <ProjectRow key={project.id} project={project} refetch={refetch} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function ProjectRow({ project, refetch }: { project: Project; refetch: () => void }) {
    const t = useTranslations();
    const img = usePreviewUrl(project);
    return (
        <div className="group relative grid grid-cols-[1fr_140px_140px_72px] items-center gap-4 border-b border-border px-4 py-2 last:border-b-0 hover:bg-background-hover">
            <Link
                href={`${Routes.PROJECT}/${project.id}`}
                aria-label={t(transKeys.dashboard.card.open, { name: project.name })}
                className="absolute inset-0 z-10"
            />
            <div className="flex min-w-0 items-center gap-3">
                <div className="relative h-8 w-12 shrink-0 overflow-hidden rounded-sm border border-border">
                    {img ? (
                        <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover object-top" loading="lazy" />
                    ) : (
                        <ThumbnailPlaceholder name={project.name} />
                    )}
                </div>
                <span className="truncate text-mini font-medium text-foreground-primary">{project.name}</span>
            </div>
            <span className="font-mono text-micro text-foreground-secondary">{timeAgo(project.metadata.updatedAt)}</span>
            <span className="font-mono text-micro text-foreground-secondary">
                {new Date(project.metadata.createdAt).toLocaleDateString()}
            </span>
            <div className="relative z-20 flex items-center justify-end gap-1">
                <StarButton projectId={project.id} />
                <SettingsDropdown project={project} refetch={refetch} />
            </div>
        </div>
    );
}

/** Empty state: icon, a short message and an optional call to action. */
export function EmptyState({
    title,
    description,
    icon: Icon = FolderOpen,
    action,
}: {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
}) {
    return (
        <div className="flex max-w-sm flex-col items-center gap-2">
            <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background-secondary text-foreground-tertiary">
                <Icon className="h-5 w-5" />
            </span>
            <p className="text-small font-medium text-foreground-primary">{title}</p>
            {description && <p className="text-mini text-foreground-secondary">{description}</p>}
            {action && <div className="mt-2">{action}</div>}
        </div>
    );
}
