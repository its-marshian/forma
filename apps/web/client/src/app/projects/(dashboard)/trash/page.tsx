'use client';

import { transKeys } from '@/i18n/keys';
import { Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { EmptyState, ProjectBrowser } from '../../_components/dashboard/project-browser';

/** Placeholder until projects are soft-deleted; deleting is permanent today. */
export default function TrashPage() {
    const t = useTranslations();
    return (
        <ProjectBrowser
            title={t(transKeys.dashboard.trash.title)}
            description={t(transKeys.dashboard.descriptions.trash)}
            projects={[]}
            isLoading={false}
            refetch={() => undefined}
            emptyState={<EmptyState icon={Trash2} title={t(transKeys.dashboard.trash.empty)} />}
        />
    );
}
