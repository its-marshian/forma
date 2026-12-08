import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { Ban, Move } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';

/**
 * Shown while dragging an element on the canvas: free placement (Alt-drag) leaves the responsive
 * layout, and some elements can't be reordered in code.
 */
export const FreePlacementHint = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const move = editorEngine.move;

    const hint = move.isFreeDragInProgress
        ? {
              icon: Move,
              title: t(transKeys.editor.freePlacement.title),
              description: t(transKeys.editor.freePlacement.description),
          }
        : move.isReorderBlocked
          ? {
                icon: Ban,
                title: t(transKeys.editor.reorderBlocked.title),
                description: t(transKeys.editor.reorderBlocked.description),
            }
          : null;
    if (!hint) return null;
    const Icon = hint.icon;

    return (
        <div className="pointer-events-none absolute bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-signal-orange/40 bg-background-onlook/95 px-3 py-2 shadow-lg backdrop-blur">
            <Icon className="h-3.5 w-3.5 shrink-0 text-signal-orange" />
            <span className="text-mini font-medium whitespace-nowrap text-foreground-primary">{hint.title}</span>
            <span className="text-mini text-foreground-secondary">{hint.description}</span>
        </div>
    );
});
