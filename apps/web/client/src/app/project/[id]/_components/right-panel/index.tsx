'use client';

import { Hotkey } from '@/components/hotkey';
import { useEditorEngine } from '@/components/store/editor';
import { RightPanelTab } from '@/components/store/editor/state';
import { CurrentUserAvatar } from '@/components/ui/avatar-dropdown';
import { transKeys } from '@/i18n/keys';
import { EditorMode } from '@onlook/models';
import { HotkeyLabel } from '@onlook/ui/hotkey-label';
import { Icons } from '@onlook/ui/icons/index';
import { ResizablePanel } from '@onlook/ui/resizable';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { PublishButton } from '../top-bar/publish';
import { ChatTab } from './chat-tab';
import { ChatControls } from './chat-tab/controls';
import { ChatHistory } from './chat-tab/history';
import { ChatPanelDropdown } from './chat-tab/panel-dropdown';
import { DesignTab } from './design-tab';
import { SimpleTab } from './simple-tab';

export const RIGHT_PANEL_WIDTH = 320;

/** The AI chat: its header (conversation menu, new chat) and messages. */
const ChatPane = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const [isChatHistoryOpen, setIsChatHistoryOpen] = useState(false);
    const currentConversation = editorEngine.chat.conversation.current;

    return (
        <div className="flex h-full flex-col">
            <div className="flex h-10 w-full flex-row items-center border-b border-border p-1">
                <ChatPanelDropdown isChatHistoryOpen={isChatHistoryOpen} setIsChatHistoryOpen={setIsChatHistoryOpen}>
                    <div className="group flex cursor-pointer items-center gap-1.5 rounded-md bg-transparent p-1 px-2 text-mini font-medium text-foreground-primary hover:bg-background-hover">
                        <Icons.Sparkles className="mr-0.5 h-3.5 w-3.5 text-straw-400" />
                        {t(transKeys.editor.panels.edit.tabs.chat.name)}
                        <Icons.ChevronDown className="ml-0.5 h-3 w-3 text-muted-foreground group-hover:text-foreground-primary" />
                    </div>
                </ChatPanelDropdown>
                <div className="ml-auto">
                    <ChatControls />
                </div>
            </div>
            <ChatHistory isOpen={isChatHistoryOpen} onOpenChange={setIsChatHistoryOpen} />
            <div className="flex-1 overflow-y-auto">
                {currentConversation && (
                    <ChatTab conversationId={currentConversation.id} projectId={editorEngine.projectId} />
                )}
            </div>
        </div>
    );
});

function IconButton({
    name,
    label,
    onClick,
    disabled,
    children,
}: {
    /** Accessible name: the tooltip only shows on hover, so screen readers need this. */
    name: string;
    label: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    children: ReactNode;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span>
                    <button
                        type="button"
                        aria-label={name}
                        onClick={onClick}
                        disabled={disabled}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-secondary transition-colors hover:bg-background-hover hover:text-foreground-primary disabled:pointer-events-none disabled:opacity-40"
                    >
                        {children}
                    </button>
                </span>
            </TooltipTrigger>
            <TooltipContent side="bottom" hideArrow>
                {label}
            </TooltipContent>
        </Tooltip>
    );
}

/** Figma-style header: who's here, undo/redo, preview and publish. */
const DesignHeader = observer(() => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const busy = editorEngine.chat.isStreaming;

    return (
        <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border px-2">
            <CurrentUserAvatar className="size-7 cursor-pointer hover:border-foreground-primary" />
            <div className="ml-auto flex items-center">
                <IconButton
                    name={t(transKeys.editor.header.undo)}
                    label={<HotkeyLabel hotkey={Hotkey.UNDO} />}
                    onClick={() => editorEngine.action.undo()}
                    disabled={!editorEngine.history.canUndo || busy}
                >
                    <Icons.Reset className="h-4 w-4" />
                </IconButton>
                <IconButton
                    name={t(transKeys.editor.header.redo)}
                    label={<HotkeyLabel hotkey={Hotkey.REDO} />}
                    onClick={() => editorEngine.action.redo()}
                    disabled={!editorEngine.history.canRedo || busy}
                >
                    <Icons.Reset className="h-4 w-4 scale-x-[-1]" />
                </IconButton>
                <IconButton
                    name={t(transKeys.editor.modes.preview.name)}
                    label={<HotkeyLabel hotkey={Hotkey.PREVIEW} />}
                    onClick={() => (editorEngine.state.editorMode = EditorMode.PREVIEW)}
                >
                    <Icons.Play className="h-4 w-4" />
                </IconButton>
            </div>
            <PublishButton />
        </div>
    );
});

/**
 * Right side. Advanced: header (undo/redo, preview, publish) + Design (CSS properties) | Chat tabs.
 * Simple: Chat | Edit tabs, where Edit holds plain-language controls; wider, top bar has the actions.
 */
export const RightPanel = observer(({ simple = false }: { simple?: boolean }) => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();
    const width = simple ? 400 : RIGHT_PANEL_WIDTH;
    const tab = editorEngine.state.rightPanelTab;
    const zoom = Math.round(editorEngine.canvas.scale * 100);

    const tabs = simple
        ? [
              { value: RightPanelTab.CHAT, label: t(transKeys.editor.panels.edit.tabs.chat.name) },
              { value: RightPanelTab.DESIGN, label: t(transKeys.editor.simple.tab) },
          ]
        : [
              { value: RightPanelTab.DESIGN, label: t(transKeys.editor.panels.design) },
              { value: RightPanelTab.CHAT, label: t(transKeys.editor.panels.edit.tabs.chat.name) },
          ];

    return (
        <div className="group/panel flex h-full w-full border-l border-border bg-background-secondary">
            <ResizablePanel side="right" defaultWidth={width} forceWidth={width} minWidth={240} maxWidth={simple ? 720 : 500}>
                <div className="flex h-full flex-col">
                    {!simple && <DesignHeader />}
                    <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border px-2">
                        {tabs.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                aria-pressed={tab === item.value}
                                onClick={() => (editorEngine.state.rightPanelTab = item.value)}
                                className={cn(
                                    'h-7 rounded-md px-2.5 text-mini font-medium transition-colors',
                                    tab === item.value
                                        ? 'bg-background-active text-foreground-primary'
                                        : 'text-foreground-tertiary hover:text-foreground-primary',
                                )}
                            >
                                {item.label}
                            </button>
                        ))}
                        <span className="ml-auto font-mono text-micro text-foreground-tertiary">{zoom}%</span>
                    </div>
                    <div className="relative min-h-0 flex-1">
                        <div className={cn('absolute inset-0 overflow-y-auto', tab !== RightPanelTab.DESIGN && 'hidden')}>
                            {simple ? <SimpleTab /> : <DesignTab />}
                        </div>
                        <div className={cn('absolute inset-0', tab !== RightPanelTab.CHAT && 'hidden')}>
                            <ChatPane />
                        </div>
                    </div>
                </div>
            </ResizablePanel>
        </div>
    );
});
