import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { friendlyError } from '@/utils/friendly-error';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

const EAS_BUILD_DOCS = 'https://docs.expo.dev/build/introduction/';

/**
 * Mobile apps go to the App Store and Google Play through Expo's EAS from the owner's own
 * accounts; Lathe doesn't build them. This section gives the code (cleaned of editor plumbing,
 * with `eas.json` and a store guide in its README) and the steps.
 */
export const AppStoresSection = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const { data: project } = api.project.get.useQuery({ projectId: editorEngine.projectId });
    const [isDownloading, setIsDownloading] = useState(false);

    const download = async () => {
        setIsDownloading(true);
        try {
            const result = await editorEngine.activeSandbox.downloadFiles(project?.name);
            if (!result?.downloadUrl) throw new Error('Failed to generate download URL');
            window.open(result.downloadUrl, '_blank');
            toast.success(t(transKeys.projects.actions.downloadSuccess));
        } catch (error) {
            toast.error(t(transKeys.projects.actions.downloadError), { description: friendlyError(error) });
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2 text-foreground-primary">
                <Icons.Mobile className="h-4 w-4" />
                <span>{t(transKeys.editor.publish.appStores.title)}</span>
            </div>
            <p className="text-small text-foreground-secondary">{t(transKeys.editor.publish.appStores.description)}</p>
            <ol className="list-decimal space-y-1 pl-5 text-small text-foreground-secondary">
                <li>{t(transKeys.editor.publish.appStores.step1)}</li>
                <li>{t(transKeys.editor.publish.appStores.step2)}</li>
                <li>{t(transKeys.editor.publish.appStores.step3)}</li>
            </ol>
            <div className="flex items-center gap-3">
                <Button size="sm" onClick={() => void download()} disabled={isDownloading}>
                    <Icons.Download className="mr-2 h-4 w-4" />
                    {isDownloading
                        ? t(transKeys.editor.publish.appStores.downloading)
                        : t(transKeys.editor.publish.appStores.download)}
                </Button>
                <a
                    href={EAS_BUILD_DOCS}
                    target="_blank"
                    rel="noreferrer"
                    className="text-small text-foreground-tertiary underline-offset-2 hover:underline"
                >
                    {t(transKeys.editor.publish.appStores.guide)}
                </a>
            </div>
        </div>
    );
});
