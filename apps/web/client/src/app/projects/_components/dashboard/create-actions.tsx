'use client';

import { useCreateBlankProject } from '@/hooks/use-create-blank-project';
import { transKeys } from '@/i18n/keys';
import { Routes } from '@/utils/constants';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { Monitor, Smartphone, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

/** "Create" buttons at the top right of every dashboard page. */
export function CreateActions() {
    const t = useTranslations();
    const { handleStartBlankProject, isCreatingProject } = useCreateBlankProject();

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => void handleStartBlankProject()} disabled={isCreatingProject} size="sm" className="gap-1.5 text-mini">
                {isCreatingProject ? (
                    <Icons.LoadingSpinner className="size-3.5 animate-spin" />
                ) : (
                    <Monitor className="size-3.5" />
                )}
                {isCreatingProject ? t(transKeys.dashboard.create.creating) : t(transKeys.dashboard.create.webApp)}
            </Button>
            <Button variant="outline" disabled size="sm" className="gap-1.5 text-mini">
                <Smartphone className="size-3.5" />
                {t(transKeys.dashboard.create.mobileApp)}
                <span className="rounded-sm bg-background-tertiary px-1 py-px font-mono text-[10px] text-foreground-secondary">
                    {t(transKeys.dashboard.create.soon)}
                </span>
            </Button>
            <Button variant="outline" asChild size="sm" className="gap-1.5 text-mini">
                <Link href={Routes.IMPORT_PROJECT}>
                    <Upload className="size-3.5" />
                    {t(transKeys.dashboard.create.import)}
                </Link>
            </Button>
        </div>
    );
}
