'use client';

import { transKeys } from '@/i18n/keys';
import { Routes } from '@/utils/constants';
import { Button } from '@onlook/ui/button';
import { Monitor, Smartphone, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { NewSiteDialog } from '../new-site';

/** "Create" buttons at the top right of every dashboard page. */
export function CreateActions() {
    const t = useTranslations();
    const [isNewSiteOpen, setIsNewSiteOpen] = useState(false);

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setIsNewSiteOpen(true)} size="sm" className="gap-1.5 text-mini">
                <Monitor className="size-3.5" />
                {t(transKeys.dashboard.create.webApp)}
            </Button>
            <NewSiteDialog open={isNewSiteOpen} onOpenChange={setIsNewSiteOpen} />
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
