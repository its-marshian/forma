import { useEditorEngine } from '@/components/store/editor';
import { useHostingType } from '@/components/store/hosting';
import { DeploymentStatus, DeploymentType } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import { DropdownMenuTrigger } from '@onlook/ui/dropdown-menu';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { transKeys } from '@/i18n/keys';
import { isPublishingEnabled } from '@/utils/features';

export const TriggerButton = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const { deployment: previewDeployment, isDeploying: isPreviewDeploying } = useHostingType(DeploymentType.PREVIEW);
    const { deployment: customDeployment, isDeploying: isCustomDeploying } = useHostingType(DeploymentType.CUSTOM);
    const isPreviewCompleted = previewDeployment?.status === DeploymentStatus.COMPLETED;
    const isCustomCompleted = customDeployment?.status === DeploymentStatus.COMPLETED;
    const isPreviewFailed = previewDeployment?.status === DeploymentStatus.FAILED;
    const isCustomFailed = customDeployment?.status === DeploymentStatus.FAILED;

    const isCompleted = isPreviewCompleted || isCustomCompleted;
    const isFailed = isPreviewFailed || isCustomFailed;
    const isDeploying = isPreviewDeploying || isCustomDeploying;

    let colorClasses = 'border-transparent bg-primary text-primary-foreground hover:bg-primary/90';
    let icon: React.ReactNode | null = <Icons.Globe className="mr-1 h-4 w-4" />;
    let text = t(transKeys.editor.publish.publishShort);

    if (isCompleted) {
        colorClasses =
            'border-straw-400/40 bg-straw-400/10 text-straw-300 hover:bg-straw-400/20 hover:border-straw-400/70';
        text = editorEngine.history.length > 0 ? t(transKeys.editor.publish.update) : t(transKeys.editor.publish.status.live);
        icon = <Icons.Globe className="mr-1 h-4 w-4" />;
    } else if (isDeploying) {
        icon = <Icons.LoadingSpinner className="mr-1 h-4 w-4 animate-spin" />;
        text = t(transKeys.editor.publish.publishing);
    } else if (isFailed) {
        colorClasses =
            'border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 hover:text-red-600 hover:border-red-500';
        icon = <Icons.ExclamationTriangle className="mr-1 h-4 w-4" />;
    } else {
        colorClasses = 'border-transparent bg-primary text-primary-foreground hover:bg-primary/90';
    }
    if (!isPublishingEnabled()) {
        // V1 is design only: the menu exports the code instead.
        colorClasses = 'border-transparent bg-primary text-primary-foreground hover:bg-primary/90';
        icon = <Icons.Download className="mr-1 h-4 w-4" />;
        text = t(transKeys.editor.publish.export);
    }

    return (
        <DropdownMenuTrigger asChild>
            <Button
                variant="default"
                size="sm"
                className={cn(
                    'px-3 flex items-center border text-mini font-medium justify-center shadow-sm h-7 rounded-lg transition-all duration-150 ease-soft',
                    colorClasses,
                )}
            >
                {icon}
                {text}
            </Button>
        </DropdownMenuTrigger>
    );
});
