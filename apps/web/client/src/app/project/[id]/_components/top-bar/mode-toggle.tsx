import { Hotkey } from '@/components/hotkey';
import { useEditorEngine } from '@/components/store/editor';
import { Workspace } from '@/components/store/editor/state';
import { transKeys } from '@/i18n/keys';
import { EditorMode } from '@onlook/models';
import { HotkeyLabel } from '@onlook/ui/hotkey-label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { Eye, Sparkles, SquareMousePointer, type LucideIcon } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';

const WORKSPACES: { value: Workspace; icon: LucideIcon }[] = [
    { value: Workspace.AUTONOMOUS, icon: Sparkles },
    { value: Workspace.DESIGN, icon: SquareMousePointer },
];

/** The Autonomous | Design switch. Remembered per browser. */
export const WorkspaceSwitch = observer(({ fullWidth = false }: { fullWidth?: boolean }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const state = editorEngine.state;
    const workspace = state.workspace;
    const index = WORKSPACES.findIndex((w) => w.value === workspace);

    const labels: Record<Workspace, { name: string; hint: string }> = {
        [Workspace.AUTONOMOUS]: {
            name: t(transKeys.editor.workspace.autonomous),
            hint: t(transKeys.editor.workspace.autonomousHint),
        },
        [Workspace.DESIGN]: {
            name: t(transKeys.editor.workspace.design),
            hint: t(transKeys.editor.workspace.designHint),
        },
    };

    return (
        <div
            className={cn(
                'relative rounded-lg border border-border bg-background-secondary p-0.5',
                fullWidth && 'w-full',
            )}
        >
            <motion.div
                className="absolute inset-y-0.5 left-0.5 rounded-md border border-border bg-background-active shadow-sm"
                initial={false}
                animate={{ width: 'calc((100% - 4px) / 2)', x: `${index * 100}%` }}
                transition={{ type: 'tween', ease: [0.25, 1, 0.5, 1], duration: 0.2 }}
            />
            <div className="relative grid h-6 grid-cols-2" role="radiogroup">
                {WORKSPACES.map(({ value, icon: Icon }) => {
                    const active = workspace === value;
                    return (
                        <Tooltip key={value}>
                            <TooltipTrigger asChild>
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => (state.workspace = value)}
                                    className={cn(
                                        'flex h-6 items-center justify-center gap-1.5 rounded-md px-3 text-mini font-medium whitespace-nowrap transition-colors duration-150',
                                        !fullWidth && 'min-w-[104px]',
                                        active
                                            ? 'text-foreground-primary'
                                            : 'text-foreground-tertiary hover:text-foreground-primary',
                                    )}
                                >
                                    <Icon className={cn('h-3.5 w-3.5', active && 'text-straw-400')} />
                                    {labels[value].name}
                                </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="mt-0" hideArrow>
                                {labels[value].hint}
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
            </div>
        </div>
    );
});

/** Top bar (Autonomous): the workspace switch and the Preview toggle. */
export const ModeToggle = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const state = editorEngine.state;
    const mode = state.editorMode;

    return (
        <div className="mt-0.5 flex items-center gap-1.5">
            <WorkspaceSwitch />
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
