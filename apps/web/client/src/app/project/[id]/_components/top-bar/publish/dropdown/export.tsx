import { useEditorEngine } from '@/components/store/editor';
import { useStateManager } from '@/components/store/state';
import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { RouterType } from '@onlook/models';
import { ProductType } from '@onlook/stripe';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { Separator } from '@onlook/ui/separator';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useDownloadCode } from '../../use-download-code';
import { AppStoresSection } from './app-stores';
import { GitHubSection } from './github';

/**
 * The top-bar menu while publishing is off (V1 is design only): take the code away instead of
 * putting the site online. Exporting code is part of Pro, as in the project menu.
 */
export const ExportDropdown = observer(() => {
    const editorEngine = useEditorEngine();
    const stateManager = useStateManager();
    const t = useTranslations();
    const { data: subscription } = api.subscription.get.useQuery();
    const isPro = subscription?.product.type === ProductType.PRO;
    const { download, isDownloading, canDownload } = useDownloadCode();
    const isExpo = editorEngine.activeSandbox.routerConfig?.type === RouterType.EXPO;

    if (!isPro) {
        return (
            <div className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-2 text-foreground-primary">
                    <Icons.Download className="h-4 w-4" />
                    <span>{t(transKeys.editor.publish.exportTitle)}</span>
                </div>
                <p className="text-small text-foreground-secondary">{t(transKeys.editor.publish.exportProOnly)}</p>
                <Button
                    size="sm"
                    className="self-start"
                    onClick={() => {
                        editorEngine.state.publishOpen = false;
                        stateManager.isSubscriptionModalOpen = true;
                    }}
                >
                    {t(transKeys.editor.publish.seePlans)}
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col rounded-md text-foreground-secondary">
            {isExpo ? (
                <AppStoresSection />
            ) : (
                <div className="flex flex-col gap-3 p-4">
                    <div className="flex items-center gap-2 text-foreground-primary">
                        <Icons.Download className="h-4 w-4" />
                        <span>{t(transKeys.editor.publish.exportTitle)}</span>
                    </div>
                    <p className="text-small text-foreground-secondary">{t(transKeys.editor.publish.exportHint)}</p>
                    <Button
                        size="sm"
                        className="self-start"
                        onClick={() => void download()}
                        disabled={isDownloading || !canDownload}
                    >
                        <Icons.Download className="mr-2 h-4 w-4" />
                        {isDownloading
                            ? t(transKeys.projects.actions.downloadingCode)
                            : t(transKeys.projects.actions.downloadCode)}
                    </Button>
                </div>
            )}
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
            {/* GitHub is for developers; Simple mode leaves it out. */}
            {editorEngine.state.isAdvanced && (
                <>
                    <Separator />
                    <GitHubSection />
                </>
            )}
        </div>
    );
});
