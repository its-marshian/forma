'use client';

import { useCreateBlankProject } from '@/hooks/use-create-blank-project';
import { transKeys } from '@/i18n/keys';
import { Routes } from '@/utils/constants';
import { getFileUrlFromStorage } from '@/utils/supabase/client';
import { STORAGE_BUCKETS } from '@onlook/constants';
import type { Project } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { timeAgo } from '@onlook/utility';
import { Monitor, Plus, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useMemo } from 'react';
import { SettingsDropdown } from '../settings';
import { useStarred } from './starred-context';

export function usePreviewUrl(project: Project): string | null {
    return useMemo(() => {
        const preview = project.metadata.previewImg;
        if (!preview) return null;
        if (preview.type === 'url') return preview.url ?? null;
        const path = preview.storagePath?.path;
        if (!path) return null;
        return getFileUrlFromStorage(preview.storagePath?.bucket ?? STORAGE_BUCKETS.PREVIEW_IMAGES, path) ?? null;
    }, [project.metadata.previewImg]);
}

/** Placeholder thumbnail for projects that have no preview image yet. */
export function ThumbnailPlaceholder({ name }: { name: string }) {
    return (
        <div
            className="absolute inset-0 flex items-center justify-center bg-background-tertiary"
            style={{
                backgroundImage:
                    'linear-gradient(to right, rgb(255 255 255 / 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.04) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
            }}
        >
            <span className="font-display text-title3 text-foreground-tertiary select-none">
                {name.trim().charAt(0).toUpperCase() || '·'}
            </span>
        </div>
    );
}

export function StarButton({ projectId, className }: { projectId: string; className?: string }) {
    const t = useTranslations();
    const { isStarred, toggleStar } = useStarred();
    const starred = isStarred(projectId);
    return (
        <button
            type="button"
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleStar(projectId);
            }}
            aria-label={starred ? t(transKeys.dashboard.card.unstar) : t(transKeys.dashboard.card.star)}
            aria-pressed={starred}
            className={cn(
                'flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-background-hover',
                className,
            )}
        >
            <Star className={cn('h-3.5 w-3.5', starred ? 'fill-straw-400 text-straw-400' : 'text-foreground-secondary')} />
        </button>
    );
}

/** Grid card: thumbnail on top, name and last edit below, star and ⋯ menu on hover. */
export function ProjectTile({ project, refetch }: { project: Project; refetch: () => void }) {
    const t = useTranslations();
    const img = usePreviewUrl(project);
    const { isStarred } = useStarred();
    const starred = isStarred(project.id);

    return (
        <div className="group relative overflow-hidden rounded-lg border border-border bg-background-secondary transition-all duration-200 hover:-translate-y-0.5 hover:border-straw-400/50 hover:shadow-lg hover:shadow-black/30 focus-within:border-straw-400/60">
            <Link
                href={`${Routes.PROJECT}/${project.id}`}
                aria-label={t(transKeys.dashboard.card.open, { name: project.name })}
                className="absolute inset-0 z-10 outline-none"
            />
            <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-background-tertiary">
                {img ? (
                    <img
                        src={img}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                        loading="lazy"
                    />
                ) : (
                    <ThumbnailPlaceholder name={project.name} />
                )}
                <div
                    className={cn(
                        'absolute right-2 top-2 z-20 flex items-center gap-1 rounded-md bg-background/80 backdrop-blur transition-opacity',
                        starred ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100',
                    )}
                >
                    <StarButton projectId={project.id} />
                    <SettingsDropdown project={project} refetch={refetch} />
                </div>
            </div>
            <div className="flex items-center gap-2.5 px-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-straw-400/15 text-straw-400">
                    <Monitor className="h-3.5 w-3.5" aria-label={t(transKeys.dashboard.card.webApp)} />
                </span>
                <div className="min-w-0">
                    <p className="truncate text-small font-medium text-foreground-primary">{project.name}</p>
                    <p className="truncate text-micro text-foreground-tertiary">
                        {t(transKeys.dashboard.card.edited, { time: timeAgo(project.metadata.updatedAt) })}
                    </p>
                </div>
            </div>
        </div>
    );
}

/** Dashed first tile in the grid that starts a blank web app. */
export function NewProjectTile() {
    const t = useTranslations();
    const { handleStartBlankProject, isCreatingProject } = useCreateBlankProject();
    return (
        <button
            type="button"
            onClick={() => void handleStartBlankProject()}
            disabled={isCreatingProject}
            className="group flex flex-col overflow-hidden rounded-lg border border-dashed border-border text-left transition-colors hover:border-straw-400/60 hover:bg-background-secondary disabled:opacity-60"
        >
            <div className="flex aspect-[16/10] w-full items-center justify-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background-secondary text-foreground-secondary transition-colors group-hover:border-straw-400/60 group-hover:text-straw-400">
                    {isCreatingProject ? (
                        <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
                    ) : (
                        <Plus className="h-4 w-4" />
                    )}
                </span>
            </div>
            <div className="px-3 py-2.5">
                <p className="text-small font-medium text-foreground-primary">
                    {isCreatingProject ? t(transKeys.dashboard.create.creating) : t(transKeys.dashboard.newTile.title)}
                </p>
                <p className="truncate text-micro text-foreground-tertiary">{t(transKeys.dashboard.newTile.description)}</p>
            </div>
        </button>
    );
}
