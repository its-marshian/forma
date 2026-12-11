import { useEditorEngine } from '@/components/store/editor';
import { DropdownMenu, DropdownMenuContent } from '@onlook/ui/dropdown-menu';
import { observer } from 'mobx-react-lite';
import { PublishDropdown } from './dropdown';
import { DomainWizard } from './dropdown/custom-domain/domain-wizard';
import { CustomDomainProvider } from './dropdown/custom-domain/provider';
import { SiteDetailsDialog } from './site-details-dialog';
import { TriggerButton } from './trigger-button';
import { isPublishingEnabled } from '@/utils/features';

export const PublishButton = observer(() => {
    const editorEngine = useEditorEngine();

    return (
        <>
            <DropdownMenu
                modal={false}
                open={editorEngine.state.publishOpen}
                onOpenChange={(open: boolean) => {
                    editorEngine.state.publishOpen = open;
                }}
            >
                <TriggerButton />
                <DropdownMenuContent align="end" className="w-96 p-0 text-sm">
                    <PublishDropdown />
                </DropdownMenuContent>
            </DropdownMenu>
            {/* Outside the menu, so they stay open when the menu closes. */}
            {isPublishingEnabled() && (
                <CustomDomainProvider>
                    <DomainWizard
                        open={editorEngine.state.domainWizardOpen}
                        onOpenChange={(open) => {
                            editorEngine.state.domainWizardOpen = open;
                        }}
                    />
                </CustomDomainProvider>
            )}
            <SiteDetailsDialog />
        </>
    );
});
