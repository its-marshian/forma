'use client';

import { Hotkey } from '@/components/hotkey';
import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { EditorMode } from '@onlook/models';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@onlook/ui/dropdown-menu';
import { HotkeyLabel } from '@onlook/ui/hotkey-label';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { ToggleGroup, ToggleGroupItem } from '@onlook/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { TerminalArea } from './terminal-area';

const TOOLBAR_ITEMS = ({ t }: { t: ReturnType<typeof useTranslations> }) => [
    {
        mode: EditorMode.DESIGN,
        icon: Icons.CursorArrow,
        hotkey: Hotkey.SELECT,
        disabled: false,
        draggable: false,
        label: t(transKeys.editor.toolbar.tools.select.name),
        tooltip: t(transKeys.editor.toolbar.tools.select.tooltip),
    },
    {
        mode: EditorMode.PAN,
        icon: Icons.Hand,
        hotkey: Hotkey.PAN,
        disabled: false,
        draggable: false,
        label: t(transKeys.editor.toolbar.tools.pan.name),
        tooltip: t(transKeys.editor.toolbar.tools.pan.tooltip),
    },
    // {
    //     mode: InsertMode.INSERT_DIV,
    //     icon: Icons.Square,
    //     hotkey: Hotkey.INSERT_DIV,
    //     disabled: false,
    //     draggable: true,
    //     label: t(transKeys.editor.toolbar.tools.insertDiv.name),
    //     tooltip: t(transKeys.editor.toolbar.tools.insertDiv.tooltip),
    // },
    // {
    //     mode: InsertMode.INSERT_TEXT,
    //     icon: Icons.Text,
    //     hotkey: Hotkey.INSERT_TEXT,
    //     disabled: false,
    //     draggable: true,
    //     label: t(transKeys.editor.toolbar.tools.insertText.name),
    //     tooltip: t(transKeys.editor.toolbar.tools.insertText.tooltip),
    // },
];

const SCREEN_SIZES = [
    { id: 'desktop', icon: Icons.Desktop, width: 1440, height: 900 },
    { id: 'tablet', icon: Icons.Tablet, width: 834, height: 1112 },
    { id: 'phone', icon: Icons.Mobile, width: 390, height: 844 },
] as const;

/** Figma-style "frame" tool: put another screen on the canvas, e.g. the same page on a phone. */
const AddScreenMenu = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();

    const add = async (size: { width: number; height: number }) => {
        const added = await editorEngine.frames.addScreen(size);
        if (!added) {
            toast.error(t(transKeys.editor.screens.limit));
            return;
        }
        editorEngine.canvas.fitToView();
    };

    return (
        <DropdownMenu>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            aria-label={t(transKeys.editor.screens.add)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-foreground-tertiary transition-colors duration-150 ease-soft hover:bg-background-hover hover:text-foreground-primary"
                        >
                            <Icons.Frame className="h-4 w-4" />
                        </button>
                    </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent sideOffset={5} hideArrow>
                    {t(transKeys.editor.screens.add)}
                </TooltipContent>
            </Tooltip>
            <DropdownMenuContent side="top" align="center" sideOffset={8} className="min-w-48">
                {SCREEN_SIZES.map((size) => (
                    <DropdownMenuItem key={size.id} onSelect={() => void add(size)} className="gap-2">
                        <size.icon className="h-4 w-4" />
                        <span className="flex-1">{t(transKeys.editor.screens[size.id])}</span>
                        <span className="font-mono text-micro text-foreground-tertiary">
                            {size.width}×{size.height}
                        </span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
});

export const BottomBar = observer(({ showCodeToggle = true }: { showCodeToggle?: boolean }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const toolbarItems = TOOLBAR_ITEMS({ t });
    const mode = editorEngine.state.editorMode;
    const shouldShow = mode === EditorMode.DESIGN || mode === EditorMode.PAN || mode === EditorMode.CODE;
    const isCode = mode === EditorMode.CODE;

    return (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-4 overflow-hidden">
            <AnimatePresence mode="wait">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{
                        opacity: shouldShow ? 1 : 0,
                        y: shouldShow ? 0 : 20,
                    }}
                    className="flex flex-col overflow-hidden rounded-xl border border-border bg-background-secondary p-1 shadow-xl shadow-black/40"
                    transition={{
                        type: 'spring',
                        bounce: 0.1,
                        duration: 0.4,
                        stiffness: 200,
                        damping: 25,
                    }}
                    style={{
                        pointerEvents: shouldShow ? 'auto' : 'none',
                        visibility: shouldShow ? 'visible' : 'hidden'
                    }}
                >
                    <TerminalArea>
                        <div className="flex items-center gap-0.5">
                        <ToggleGroup
                            type="single"
                            value={editorEngine.state.editorMode}
                            onValueChange={(value) => {
                                if (value) {
                                    editorEngine.state.editorMode = value as EditorMode;
                                }
                            }}
                            className="gap-0.5"
                        >
                            {toolbarItems.map((item) => (
                                <Tooltip key={item.mode}>
                                    <TooltipTrigger asChild>
                                        <ToggleGroupItem
                                            value={item.mode}
                                            variant="default"
                                            aria-label={item.hotkey.description}
                                            disabled={item.disabled}
                                            className={cn(
                                                "h-8 w-8 flex items-center justify-center rounded-lg border border-transparent transition-colors duration-150 ease-soft",
                                                editorEngine.state.editorMode === item.mode
                                                    ? "!bg-straw-400 !text-straw-950 hover:!bg-straw-300"
                                                    : "text-foreground-tertiary hover:text-foreground-primary hover:bg-background-hover"
                                            )}
                                        >
                                            <item.icon />
                                        </ToggleGroupItem>
                                    </TooltipTrigger>
                                    <TooltipContent sideOffset={5} hideArrow>
                                        <HotkeyLabel hotkey={item.hotkey} />
                                    </TooltipContent>
                                </Tooltip>
                            ))}
                        </ToggleGroup>
                        <AddScreenMenu />
                        {showCodeToggle && (
                            <>
                                <span aria-hidden className="mx-1 h-5 w-px bg-border" />
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            aria-pressed={isCode}
                                            aria-label={t(transKeys.editor.modes.code.name)}
                                            onClick={() => {
                                                editorEngine.state.editorMode = isCode ? EditorMode.DESIGN : EditorMode.CODE;
                                            }}
                                            className={cn(
                                                'flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150 ease-soft',
                                                isCode
                                                    ? 'bg-straw-400 text-straw-950 hover:bg-straw-300'
                                                    : 'text-foreground-tertiary hover:bg-background-hover hover:text-foreground-primary',
                                            )}
                                        >
                                            <Icons.Code className="h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent sideOffset={5} hideArrow>
                                        <HotkeyLabel hotkey={Hotkey.CODE} />
                                    </TooltipContent>
                                </Tooltip>
                            </>
                        )}
                        </div>
                    </TerminalArea>
                </motion.div>
            </AnimatePresence>
        </div>
    );
});
