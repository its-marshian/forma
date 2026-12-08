import { Hotkey } from '@/components/hotkey';
import { useEditorEngine } from '@/components/store/editor';
import { Workspace } from '@/components/store/editor/state';
import { transKeys } from '@/i18n/keys';
import { EditorMode } from '@onlook/models';
import { HotkeyLabel } from '@onlook/ui/hotkey-label';
import { Switch } from '@onlook/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { Eye, SlidersHorizontal, type LucideIcon } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';

/**
 * The Advanced switch (plan D14). Off = Simple: canvas, chat, library, plain controls. On = layers,
 * CSS properties, branches, code and free placement. Remembered per browser.
 */
export const AdvancedToggle = observer(({ fullWidth = false }: { fullWidth?: boolean }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const state = editorEngine.state;
    const advanced = state.isAdvanced;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <label
                    className={cn(
                        'flex h-7 cursor-pointer items-center gap-2 rounded-lg border border-border px-2.5 text-mini font-medium transition-colors duration-150 hover:bg-background-hover',
                        advanced ? 'text-foreground-primary' : 'text-foreground-secondary',
                        fullWidth && 'w-full justify-between',
                    )}
                >
                    <span className="flex items-center gap-1.5">
                        <SlidersHorizontal className={cn('h-3.5 w-3.5', advanced && 'text-straw-400')} />
                        {t(transKeys.editor.workspace.advanced)}
                    </span>
                    <Switch
                        checked={advanced}
                        onCheckedChange={(checked) => (state.workspace = checked ? Workspace.ADVANCED : Workspace.SIMPLE)}
                        aria-label={t(transKeys.editor.workspace.advanced)}
                    />
                </label>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="mt-0 max-w-64" hideArrow>
                {advanced ? t(transKeys.editor.workspace.advancedOnHint) : t(transKeys.editor.workspace.advancedOffHint)}
            </TooltipContent>
        </Tooltip>
    );
});

/** Top bar (Simple): the Advanced switch and the Preview toggle. */
export const ModeToggle = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const state = editorEngine.state;
    const mode = state.editorMode;

    return (
        <div className="mt-0.5 flex items-center gap-1.5">
            <AdvancedToggle />
            <ViewToggle
                active={mode === EditorMode.PREVIEW}
                icon={Eye}
                label={t(transKeys.editor.modes.preview.name)}
                hotkey={Hotkey.PREVIEW}
                onClick={() => (state.editorMode = mode === EditorMode.PREVIEW ? EditorMode.DESIGN : EditorMode.PREVIEW)}
            />
        </div>
    );
});

function ViewToggle({
    active,
    icon: Icon,
    label,
    hotkey,
    onClick,
}: {
    active: boolean;
    icon: LucideIcon;
    label: string;
    hotkey: Hotkey;
    onClick: () => void;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    aria-pressed={active}
                    onClick={onClick}
                    className={cn(
                        'flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-mini font-medium transition-colors duration-150',
                        active
                            ? 'border-straw-400/50 bg-straw-400/10 text-straw-300'
                            : 'border-border text-foreground-secondary hover:bg-background-hover hover:text-foreground-primary',
                    )}
                >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="mt-0" hideArrow>
                <HotkeyLabel hotkey={hotkey} />
            </TooltipContent>
        </Tooltip>
    );
}
