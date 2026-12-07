'use client';

import { transKeys } from '@/i18n/keys';
import { LayoutTemplate } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { EmptyState, ProjectBrowser, useDashboardProjects } from '../../_components/dashboard/project-browser';

export default function TemplatesPage() {
    const t = useTranslations();
    const { templates, isLoading, refetch } = useDashboardProjects();
    return (
        <ProjectBrowser
            title={t(transKeys.dashboard.templates.title)}
            description={t(transKeys.dashboard.descriptions.templates)}
            projects={templates.map((row) => row.project)}
            isLoading={isLoading}
            refetch={refetch}
            emptyState={<EmptyState icon={LayoutTemplate} title={t(transKeys.dashboard.templates.empty)} />}
        />
    );
}
