'use client';

import { transKeys } from '@/i18n/keys';
import { Routes } from '@/utils/constants';
import { Button } from '@onlook/ui/button';
import { Plus, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { NewSiteDialog } from '../new-site';

/** "Create" buttons at the top right of every dashboard page. "New project" asks what kind first. */
export function CreateActions() {
    const t = useTranslations();
    const [isNewSiteOpen, setIsNewSiteOpen] = useState(false);

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setIsNewSiteOpen(true)} size="sm" className="gap-1.5 text-mini">
                <Plus className="size-3.5" />
                {t(transKeys.dashboard.create.newProject)}
            </Button>
            <NewSiteDialog open={isNewSiteOpen} onOpenChange={setIsNewSiteOpen} />
            <Button variant="outline" asChild size="sm" className="gap-1.5 text-mini">
                <Link href={Routes.IMPORT_PROJECT}>
                    <Upload className="size-3.5" />
                    {t(transKeys.dashboard.create.import)}
                </Link>
            </Button>
        </div>
    );
}
