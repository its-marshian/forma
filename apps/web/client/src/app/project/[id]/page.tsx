import { transKeys } from '@/i18n/keys';
import { getTranslations } from 'next-intl/server';
import { api } from '@/trpc/server';
import { Main } from './_components/main';
import { ProjectProviders } from './providers';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    const projectId = (await params).id;
    const t = await getTranslations();
    if (!projectId) {
        return <div>{t(transKeys.pages.project.invalid)}</div>;
    }

    try {
        // Fetch required project data before initializing providers
        const [project, branches] = await Promise.all([
            api.project.get({ projectId }),
            api.branch.getByProjectId({ projectId }),
        ]);

        if (!project) {
            return <div>{t(transKeys.pages.project.notFound)}</div>;
        }

        return (
            <ProjectProviders project={project} branches={branches}>
                <Main />
            </ProjectProviders>
        );
    } catch (error) {
        console.error('Failed to load project data:', error);
        return (
            <div className="h-screen w-screen flex items-center justify-center">
                <div>{t(transKeys.pages.project.loadFailed)}</div>
            </div>
        );
    }
}
