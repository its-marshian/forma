import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { useEditorEngine } from '@/components/store/editor';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons/index';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { friendlyError } from '@/utils/friendly-error';

export const NoVersions = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const [isCreating, setIsCreating] = useState(false);

    const handleCreateBackup = async () => {
        try {
            setIsCreating(true);
            const branchData = editorEngine.branches.activeBranchData;

            if (!branchData) {
                throw new Error('No active branch available to create backup');
            }

            const result = await branchData.sandbox.gitManager.createCommit('Initial commit');
            if (!result.success) {
                throw new Error(result.error || 'Failed to create backup');
            }

            toast.success(t(transKeys.settingsModal.versions.created));
            editorEngine.posthog.capture('versions_create_first_commit');
        } catch (error) {
            toast.error(t(transKeys.settingsModal.versions.createFailed), {
                description: friendlyError(error),
            });
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="flex flex-col items-center gap-2 border border-dashed rounded p-12 mt-4">
            <div className="">{t(transKeys.settingsModal.versions.empty)}</div>
            <div className="text-muted-foreground text-center">
                {t(transKeys.settingsModal.versions.emptyHint)}
            </div>
            <Button
                variant="outline"
                size="sm"
                onClick={handleCreateBackup}
                disabled={isCreating}
            >
                {isCreating ? (
                    <Icons.Shadow className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                    <Icons.Plus className="h-4 w-4 mr-2" />
                )}
                {isCreating ? t(transKeys.common.saving) : t(transKeys.settingsModal.versions.create)}
            </Button>
        </div>
    );
});