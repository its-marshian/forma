import { useEditorEngine } from '@/components/store/editor';
import { useHostingType } from '@/components/store/hosting';
import { transKeys } from '@/i18n/keys';
import { Icons } from '@onlook/ui/icons';
import { useTranslations } from 'next-intl';
import { DeploymentType, RouterType } from '@onlook/models';
import { Separator } from '@onlook/ui/separator';
import { observer } from 'mobx-react-lite';
import { AdvancedSettingsSection } from './advanced-settings';
import { AppStoresSection } from './app-stores';
import { CustomDomainSection } from './custom-domain';
import { ExportDropdown } from './export';
import { GitHubSection } from './github';
import { isPublishingEnabled } from '@/utils/features';
import { LoadingState } from './loading';
import { PreviewDomainSection } from './preview-domain-section';

export const PublishDropdown = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const { isDeploying: isPreviewDeploying } = useHostingType(DeploymentType.PREVIEW);
    const { isDeploying: isCustomDeploying } = useHostingType(DeploymentType.CUSTOM);

    // V1 is design only: export the code instead of putting it online.
    if (!isPublishingEnabled()) {
        return <ExportDropdown />;
    }

    // Mobile apps go to the app stores, not web hosting (its build and site details are for websites).
    if (editorEngine.activeSandbox.routerConfig?.type === RouterType.EXPO) {
        return (
            <div className="rounded-md flex flex-col text-foreground-secondary">
                <AppStoresSection />
                {editorEngine.state.isAdvanced && (
                    <>
                        <Separator />
                        <GitHubSection />
                    </>
                )}
            </div>
        );
    }

    return (
        <div className="rounded-md flex flex-col text-foreground-secondary">
            {
                isPreviewDeploying ?
                    <LoadingState type={DeploymentType.PREVIEW} /> :
                    <PreviewDomainSection />
            }
            <Separator />
            {
                isCustomDeploying ?
                    <LoadingState type={DeploymentType.CUSTOM} /> :
                    <CustomDomainSection />
            }
            {!editorEngine.state.isAdvanced && (
                <>
                    <Separator />
                    <button
                        type="button"
                        onClick={() => {
                            editorEngine.state.publishOpen = false;
                            editorEngine.state.siteDetailsOpen = true;
                        }}
                        className="flex w-full items-center gap-3 p-4 text-left hover:bg-background-active"
                    >
                        <Icons.MagnifyingGlass className="h-4 w-4 shrink-0" />
                        <span className="flex flex-col">
                            <span className="text-foreground-primary">{t(transKeys.editor.siteDetails.title)}</span>
                            <span className="text-mini text-foreground-tertiary">{t(transKeys.editor.siteDetails.menuHint)}</span>
                        </span>
                        <Icons.ChevronRight className="ml-auto h-4 w-4" />
                    </button>
                </>
            )}
            {/* GitHub and build settings are for developers; Simple mode leaves them out. */}
            {editorEngine.state.isAdvanced && (
                <>
                    <Separator />
                    <GitHubSection />
                    <Separator />
                    <AdvancedSettingsSection />
                </>
            )}
        </div>
    );
});
