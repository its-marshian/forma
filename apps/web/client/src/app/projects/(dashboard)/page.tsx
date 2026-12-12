'use client';

import { transKeys } from '@/i18n/keys';
import { ProjectRole } from '@onlook/models';
import { Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EmptyState, ProjectBrowser, useDashboardProjects } from '../_components/dashboard/project-browser';

/** Home after sign-in: recently edited projects, with a tab for ones shared with you. */
export default function RecentsPage() {
    const t = useTranslations();
    const { all, isLoading, refetch } = useDashboardProjects();
    const [tab, setTab] = useState<'edited' | 'shared'>('edited');
    const rows = tab === 'shared' ? all.filter((row) => row.role !== ProjectRole.OWNER) : all;

    return (
        <ProjectBrowser
            title={t(transKeys.dashboard.recents.title)}
            description={t(transKeys.dashboard.descriptions.recents)}
            showNewTile={tab === 'edited'}
            projects={rows.map((row) => row.project)}
            isLoading={isLoading}
            refetch={refetch}
            tabs={[
                { id: 'edited', label: t(transKeys.dashboard.recents.tabEdited) },
                { id: 'shared', label: t(transKeys.dashboard.recents.tabShared) },
            ]}
            activeTab={tab}
            onTabChange={(id) => setTab(id === 'shared' ? 'shared' : 'edited')}
            emptyState={
                tab === 'shared' ? (
                    <EmptyState icon={Users} title={t(transKeys.dashboard.shared.empty)} />
                ) : (
                    <EmptyState
                        title={t(transKeys.dashboard.empty.title)}
                        description={t(transKeys.dashboard.empty.description)}
                    />
                )
            }
        />
    );
}
