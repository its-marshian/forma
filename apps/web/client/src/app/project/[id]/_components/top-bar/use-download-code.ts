import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { friendlyError } from '@/utils/friendly-error';
import { toast } from '@onlook/ui/sonner';
import { useTranslations } from 'next-intl';
import { usePostHog } from 'posthog-js/react';
import { useState } from 'react';

/** Zips the active branch's code and opens the download. */
export function useDownloadCode() {
    const editorEngine = useEditorEngine();
    const posthog = usePostHog();
    const t = useTranslations();
    const { data: project } = api.project.get.useQuery({ projectId: editorEngine.projectId });
    const [isDownloading, setIsDownloading] = useState(false);

    const download = async () => {
        if (!project) return;
        setIsDownloading(true);
        try {
            const result = await editorEngine.activeSandbox.downloadFiles(project.name);
            if (!result?.downloadUrl) throw new Error('Failed to generate download URL');
            window.open(result.downloadUrl, '_blank');
            posthog.capture('download_project_code', { projectId: project.id });
            toast.success(t(transKeys.projects.actions.downloadSuccess));
        } catch (error) {
            toast.error(t(transKeys.projects.actions.downloadError), { description: friendlyError(error) });
            posthog.capture('download_project_code_failed', {
                projectId: project.id,
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        } finally {
            setIsDownloading(false);
        }
    };

    return { download, isDownloading, canDownload: !!project };
}
