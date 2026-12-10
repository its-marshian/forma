import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { Button } from '@onlook/ui/button';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useCustomDomainContext } from './provider';

export const NoCustomDomain = observer(() => {
    const { openCustomDomain } = useCustomDomainContext();
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const isAdvanced = editorEngine.state.isAdvanced;

    return (
        <>
            <div className="flex items-center w-full">
                <h3 className="">{isAdvanced ? t(transKeys.settingsModal.domain.customTitle) : t(transKeys.editor.domainWizard.title)}</h3>
                <span className="ml-auto rounded-full bg-blue-400 text-white px-1.5 py-0.5 text-xs">
                    PRO
                </span>
            </div>

            <Button
                // Simple mode walks through it step by step; Advanced keeps Settings → Domain.
                onClick={
                    isAdvanced
                        ? openCustomDomain
                        : () => {
                              editorEngine.state.publishOpen = false;
                              editorEngine.state.domainWizardOpen = true;
                          }
                }
                className="w-full rounded-md p-3 bg-blue-600 border-blue border hover:bg-blue-700 text-white"
            >
                {isAdvanced ? t(transKeys.editor.publish.linkDomain) : t(transKeys.editor.domainWizard.open)}
            </Button>
        </>
    );
});
