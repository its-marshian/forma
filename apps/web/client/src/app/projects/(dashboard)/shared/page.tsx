'use client';

import { transKeys } from '@/i18n/keys';
import { ProjectRole } from '@onlook/models';
import { Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { EmptyState, ProjectBrowser, useDashboardProjects } from '../../_components/dashboard/project-browser';

export default function SharedPage() {
    const t = useTranslations();
    const { all, isLoading, refetch } = useDashboardProjects();
    return (
        <ProjectBrowser
            title={t(transKeys.dashboard.shared.title)}
            description={t(transKeys.dashboard.descriptions.shared)}
            projects={all.filter((row) => row.role !== ProjectRole.OWNER).map((row) => row.project)}
            isLoading={isLoading}
            refetch={refetch}
            emptyState={<EmptyState icon={Users} title={t(transKeys.dashboard.shared.empty)} />}
        />
    );
}
