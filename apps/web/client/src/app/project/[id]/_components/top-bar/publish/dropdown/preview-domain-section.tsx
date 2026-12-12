import { useEditorEngine } from '@/components/store/editor';
import { trackJourney } from '@/utils/analytics/journey';
import { useHostingType } from '@/components/store/hosting';
import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { friendlyError } from '@/utils/friendly-error';
import { DeploymentStatus, DeploymentType } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons/index';
import { toast } from '@onlook/ui/sonner';
import { timeAgo } from '@onlook/utility';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import stripAnsi from 'strip-ansi';
import { askAi } from '../../../right-panel/simple-tab/shared';
import { SiteAddress } from './site-address';
import { UrlSection } from './url';

export const PreviewDomainSection = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const isAdvanced = editorEngine.state.isAdvanced;
    const [isLoading, setIsLoading] = useState(false);
    const { data: project } = api.project.get.useQuery({ projectId: editorEngine.projectId });
    const { data: previewDomain, refetch: refetchPreviewDomain } = api.domain.preview.get.useQuery({ projectId: editorEngine.projectId });
    const { mutateAsync: createPreviewDomain, isPending: isCreatingDomain } = api.domain.preview.create.useMutation();
    const { deployment, publish: runPublish, isDeploying } = useHostingType(DeploymentType.PREVIEW);

    const createBaseDomain = async (name?: string): Promise<void> => {
        let previewDomain;
        try {
            previewDomain = await createPreviewDomain({ projectId: editorEngine.projectId, name });
        } catch (error) {
            toast.error(isAdvanced ? 'Failed to create preview domain' : t(transKeys.editor.publish.failedToStart), {
                description: friendlyError(error),
            });
            return;
        }
        if (!previewDomain) {
            console.error('Failed to create preview domain');
            toast.error(t(transKeys.editor.publish.previewDomainFailed));
            return;
        }
        await refetchPreviewDomain();
        publish();
    };

    const publish = async (): Promise<void> => {
        if (!project) {
            console.error('No project found');
            toast.error(t(transKeys.editor.publish.noProject));
            return;
        }
        setIsLoading(true);
        trackJourney('publish_started', { firstTime: !previewDomain });
        try {
            await runPublish({
                projectId: editorEngine.projectId,
                sandboxId: editorEngine.branches.activeBranch.sandbox.id
            });
        } catch (error) {
            console.error(error);
            trackJourney('publish_failed');
        } finally {
            setIsLoading(false);
        }
    };

    const retry = () => {
        if (!previewDomain?.url) {
            console.error(`No preview domain info found`);
            return;
        }
        publish();
    };

    const renderDomain = () => {
        if (!previewDomain) {
            return 'Something went wrong';
        }

        return (
            <>
                <div className="flex items-center w-full">
                    <h3 className="">
                        {isAdvanced ? t(transKeys.settingsModal.domain.baseTitle) : t(transKeys.editor.publish.address)}
                    </h3>
                    {deployment && deployment?.status === DeploymentStatus.COMPLETED && (
                        <div className="ml-auto flex items-center gap-2">
                            <p className="text-green-300">{t(transKeys.editor.publish.status.live)}</p>
                            <p>•</p>
                            <p>{t(transKeys.editor.publish.status.updatedAgo, { time: timeAgo(deployment.updatedAt) })}</p>
                        </div>
                    )}
                    {deployment?.status === DeploymentStatus.FAILED && (
                        <div className="ml-auto flex items-center gap-2">
                            <p className="text-red-500">{t(transKeys.editor.publish.status.error)}</p>
                        </div>
                    )}
                    {deployment?.status === DeploymentStatus.CANCELLED && (
                        <div className="ml-auto flex items-center gap-2">
                            <p className="text-foreground-secondary">{t(transKeys.editor.publish.status.cancelled)}</p>
                        </div>
                    )}
                    {isDeploying && (
                        <div className="ml-auto flex items-center gap-2">
                            <p className="">{t(transKeys.editor.publish.status.updating)}</p>
                        </div>
                    )}
                </div>
                {renderActionSection()}
            </>
        );
    };

    const renderNoDomain = () => {
        if (!isAdvanced) {
            return (
                <>
                    <div className="flex items-center w-full">
                        <h3 className="">{t(transKeys.editor.publish.address)}</h3>
                    </div>
                    <SiteAddress
                        projectId={editorEngine.projectId}
                        isPublishing={isCreatingDomain || isLoading}
                        onPublish={(name) => void createBaseDomain(name)}
                    />
                </>
            );
        }
        return (
            <>
                <div className="flex items-center w-full">
                    <h3 className="">{isAdvanced ? t(transKeys.editor.publish.publishShort) : t(transKeys.editor.publish.address)}</h3>
                </div>

                <Button disabled={isCreatingDomain} onClick={() => void createBaseDomain()} className="w-full rounded-md p-3">
                    {isCreatingDomain ? t(transKeys.editor.publish.creatingDomain) : t(transKeys.editor.publish.publish)}
                </Button>
            </>
        );
    };

    const renderActionSection = () => {
        if (!previewDomain?.url) {
            return 'Something went wrong';
        }

        return (
            <div className="w-full flex flex-col gap-2">
                <UrlSection url={previewDomain.url} isCopyable={true} />
                {deployment?.status === DeploymentStatus.FAILED || deployment?.status === DeploymentStatus.CANCELLED ? (
                    <div className="w-full flex flex-col gap-2">
                        {deployment?.error &&
                            (isAdvanced ? (
                                <p className="text-red-500 max-h-20 overflow-y-auto">{stripAnsi(deployment.error)}</p>
                            ) : (
                                // Build logs mean nothing to most people: say what happened and let the AI fix it.
                                <div className="flex flex-col gap-2">
                                    <p className="text-small text-foreground-primary">{t(transKeys.editor.publish.failed)}</p>
                                    <Button
                                        className="w-full rounded-md p-3"
                                        onClick={() =>
                                            void askAi(
                                                editorEngine,
                                                t(transKeys.editor.publish.fixPrompt, {
                                                    error: stripAnsi(deployment.error ?? '').slice(-4000),
                                                }),
                                            )
                                        }
                                    >
                                        {t(transKeys.editor.publish.askAiToFix)}
                                    </Button>
                                </div>
                            ))}
                        <Button
                            variant="outline"
                            className="w-full rounded-md p-3"
                            onClick={retry}
                        >
                            {t(transKeys.editor.publish.retryUpdate)}
                        </Button>
                    </div>
                ) : (
                    <Button
                        onClick={() => publish()}
                        variant="outline"
                        className="w-full rounded-md p-3"
                        disabled={isDeploying || isLoading}
                    >
                        {isLoading && <Icons.LoadingSpinner className="w-4 h-4 mr-2 animate-spin" />}
                        {t(transKeys.editor.publish.update)}
                    </Button>
                )}
            </div>
        );
    };

    return (
        <div className="p-4 flex flex-col items-center gap-2">
            {previewDomain?.url
                ? renderDomain()
                : renderNoDomain()}
        </div>
    );
});
