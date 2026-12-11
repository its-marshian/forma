import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { startDesignReview } from './actions';

/** "Review the design": the AI studies the project and suggests UI/UX improvements to pick from. */
export const DesignReviewButton = observer(({ className }: { className?: string }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    return (
        <Button
            variant="outline"
            size="sm"
            className={cn('gap-2', className)}
            disabled={editorEngine.chat.isStreaming}
            onClick={() => {
                startDesignReview(editorEngine, t(transKeys.editor.designReview.prompt)).catch((error: unknown) => {
                    console.error('Could not start the design review', error);
                    toast.error(t(transKeys.editor.designReview.failed));
                });
            }}
        >
            <Icons.MagicWand className="h-4 w-4" />
            {t(transKeys.editor.designReview.start)}
        </Button>
    );
});
