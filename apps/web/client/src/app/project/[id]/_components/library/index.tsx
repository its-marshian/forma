'use client';

import { useEditorEngine } from '@/components/store/editor';
import { RightPanelTab } from '@/components/store/editor/state';
import { transKeys } from '@/i18n/keys';
import { ChatType, RouterType } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { NATIVE_COMPONENT_IDS, NATIVE_DRAG_TYPE, type NativeComponentId } from './native-components';
import { Catalog, type GroupKey } from './catalog';
import { LIBRARY_DRAG_TYPE, SECTION_IDS, type SectionId } from './sections';

const bar = (className: string) => <div className={cn('rounded-[2px] bg-foreground-tertiary/40', className)} />;

/** Tiny wireframes so each section is recognisable at a glance. */
const PREVIEWS: Record<SectionId, ReactNode> = {
    navbar: (
        <div className="flex w-full items-center justify-between">
            {bar('h-1.5 w-6')}
            <div className="flex gap-1">{bar('h-1 w-3')}{bar('h-1 w-3')}{bar('h-1 w-3')}</div>
            {bar('h-2 w-5 rounded-full bg-straw-400/70')}
        </div>
    ),
    hero: (
        <div className="flex w-full flex-col items-center gap-1">
            {bar('h-2 w-20')}
            {bar('h-1 w-14')}
            <div className="mt-1 flex gap-1">{bar('h-2 w-6 rounded-full bg-straw-400/70')}{bar('h-2 w-6 rounded-full')}</div>
        </div>
    ),
    features: (
        <div className="grid w-full grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col gap-0.5 rounded-sm border border-foreground-tertiary/30 p-1">
                    {bar('h-1.5 w-1.5 bg-straw-400/70')}
                    {bar('h-1 w-full')}
                </div>
            ))}
        </div>
    ),
    pricing: (
        <div className="grid w-full grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
                <div key={i} className={cn('flex flex-col gap-0.5 rounded-sm border p-1', i === 1 ? 'border-straw-400/60' : 'border-foreground-tertiary/30')}>
                    {bar('h-1.5 w-4')}
                    {bar('h-1 w-full')}
                    {bar('h-1 w-full')}
                </div>
            ))}
        </div>
    ),
    testimonials: (
        <div className="grid w-full grid-cols-3 gap-1">
            {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col gap-0.5 rounded-sm border border-foreground-tertiary/30 p-1">
                    {bar('h-1 w-full')}
                    <div className="mt-0.5 flex items-center gap-0.5">{bar('h-1.5 w-1.5 rounded-full')}{bar('h-1 w-3')}</div>
                </div>
            ))}
        </div>
    ),
    faq: (
        <div className="flex w-full flex-col gap-1">
            {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between border-b border-foreground-tertiary/30 pb-0.5">
                    {bar('h-1 w-16')}
                    {bar('h-1 w-1')}
                </div>
            ))}
        </div>
    ),
    cta: (
        <div className="flex w-full flex-col items-center gap-1 rounded-sm bg-foreground-tertiary/25 py-1.5">
            {bar('h-1.5 w-14')}
            {bar('h-2 w-6 rounded-full bg-straw-400/70')}
        </div>
    ),
    contact: (
        <div className="flex w-full flex-col items-center gap-1">
            {bar('h-1.5 w-16 rounded-sm border border-foreground-tertiary/30 bg-transparent')}
            {bar('h-1.5 w-16 rounded-sm border border-foreground-tertiary/30 bg-transparent')}
            {bar('h-2 w-6 rounded-full bg-straw-400/70')}
        </div>
    ),
    footer: (
        <div className="flex w-full items-center justify-between border-t border-foreground-tertiary/30 pt-1">
            {bar('h-1 w-8')}
            <div className="flex gap-1">{bar('h-1 w-3')}{bar('h-1 w-3')}</div>
        </div>
    ),
};

/** Tiny wireframes for the mobile building blocks. */
const NATIVE_PREVIEWS: Record<NativeComponentId, ReactNode> = {
    heading: bar('h-2.5 w-20'),
    text: (
        <div className="flex w-full flex-col gap-1">
            {bar('h-1 w-full')}
            {bar('h-1 w-3/4')}
        </div>
    ),
    button: <div className="flex h-4 w-full items-center justify-center rounded-md bg-straw-400/70">{bar('h-1 w-6 bg-background/60')}</div>,
    image: <div className="h-8 w-full rounded-md bg-foreground-tertiary/30" />,
    input: <div className="flex h-4 w-full items-center rounded-md border border-foreground-tertiary/40 px-1">{bar('h-1 w-8')}</div>,
    box: <div className="h-7 w-full rounded-md bg-foreground-tertiary/20" />,
    card: (
        <div className="flex w-full flex-col gap-1 rounded-md border border-foreground-tertiary/30 p-1.5">
            {bar('h-1.5 w-10')}
            {bar('h-1 w-full')}
        </div>
    ),
};

/** Building blocks for mobile (Expo) apps: drag one onto a screen to insert it. */
const NativeLibrary = () => {
    const t = useTranslations();
    return (
        <div className="flex h-full flex-col">
            <div className="border-b border-border px-3 py-3">
                <h3 className="text-mini font-semibold text-foreground-primary">{t(transKeys.editor.library.title)}</h3>
                <p className="mt-1 text-micro text-foreground-tertiary">{t(transKeys.editor.library.nativeDescription)}</p>
            </div>
            <div className="grid flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto p-2">
                {NATIVE_COMPONENT_IDS.map((id) => (
                    <div
                        key={id}
                        draggable
                        onDragStart={(e) => {
                            e.dataTransfer.setData(NATIVE_DRAG_TYPE, id);
                            e.dataTransfer.effectAllowed = 'copy';
                        }}
                        title={t(transKeys.editor.library.nativeItems[id].description)}
                        className="cursor-grab rounded-lg border border-border bg-background-secondary p-2 transition-colors hover:border-foreground-tertiary/50 active:cursor-grabbing"
                    >
                        <div className="flex h-12 items-center rounded-md bg-background-tertiary/60 px-2">{NATIVE_PREVIEWS[id]}</div>
                        <p className="mt-1.5 truncate text-mini font-medium text-foreground-primary">
                            {t(transKeys.editor.library.nativeItems[id].name)}
                        </p>
                        <p className="truncate text-micro text-foreground-tertiary">
                            {t(transKeys.editor.library.nativeItems[id].description)}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

/**
 * Ready-made sections. Drag one onto any screen to insert it, or "Ask AI" to have
 * the assistant build it into the app in the app's own style.
 */
export const LibraryPanel = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const busy = editorEngine.chat.isStreaming;
    // Web sections are HTML; mobile apps get React Native building blocks instead.
    const isMobileApp = editorEngine.activeSandbox.routerConfig?.type === RouterType.EXPO;
    const [group, setGroup] = useState<GroupKey>('starters');

    const askAi = async (id: SectionId) => {
        const name = t(transKeys.editor.library.sections[id].name);
        editorEngine.state.rightPanelTab = RightPanelTab.CHAT;
        try {
            await editorEngine.chat.sendMessage(t(transKeys.editor.library.aiPrompt, { section: name }), ChatType.EDIT);
        } catch (error) {
            console.error('Failed to ask AI to add section', error);
            toast.error(t(transKeys.editor.library.aiFailed));
        }
    };

    if (isMobileApp) {
        return <NativeLibrary />;
    }

    return (
        <div className="flex h-full flex-col">
            <div className="border-b border-border px-3 py-3">
                <h3 className="text-mini font-semibold text-foreground-primary">{t(transKeys.editor.library.title)}</h3>
                <p className="mt-1 text-micro text-foreground-tertiary">{t(transKeys.editor.library.description)}</p>
            </div>
            <Catalog
                group={group}
                onGroupChange={setGroup}
                starters={
                    <>
                        {SECTION_IDS.map((id) => (
                            <div
                                key={id}
                                draggable
                                onDragStart={(e) => {
                                    e.dataTransfer.setData(LIBRARY_DRAG_TYPE, id);
                                    e.dataTransfer.effectAllowed = 'copy';
                                }}
                                className="group cursor-grab rounded-lg border border-border bg-background-secondary p-2 transition-colors hover:border-foreground-tertiary/50 active:cursor-grabbing"
                            >
                                <div className="flex h-14 items-center rounded-md bg-background-tertiary/60 px-3">{PREVIEWS[id]}</div>
                                <div className="mt-2 flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-mini font-medium text-foreground-primary">
                                            {t(transKeys.editor.library.sections[id].name)}
                                        </p>
                                        <p className="truncate text-micro text-foreground-tertiary">
                                            {t(transKeys.editor.library.sections[id].description)}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void askAi(id)}
                                        className="flex h-6 shrink-0 items-center gap-1 rounded-md border border-border px-2 text-micro font-medium text-foreground-secondary transition-colors hover:border-straw-400/50 hover:text-straw-300 disabled:pointer-events-none disabled:opacity-40"
                                    >
                                        <Icons.Sparkles className="h-3 w-3" />
                                        {t(transKeys.editor.library.askAi)}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </>
                }
            />
        </div>
    );
});
