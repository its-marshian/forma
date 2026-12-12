'use client';

import { transKeys } from '@/i18n/keys';
import { ProjectRole } from '@onlook/models';
import { useTranslations } from 'next-intl';
import { EmptyState, ProjectBrowser, useDashboardProjects } from '../../_components/dashboard/project-browser';

export default function MyProjectsPage() {
    const t = useTranslations();
    const { all, isLoading, refetch } = useDashboardProjects();
    return (
        <ProjectBrowser
            title={t(transKeys.dashboard.mine.title)}
            description={t(transKeys.dashboard.descriptions.mine)}
            showNewTile
            projects={all.filter((row) => row.role === ProjectRole.OWNER).map((row) => row.project)}
            isLoading={isLoading}
            refetch={refetch}
            emptyState={
                <EmptyState
                    title={t(transKeys.dashboard.empty.title)}
                    description={t(transKeys.dashboard.empty.description)}
                />
            }
        />
    );
}
