'use client';

import { transKeys } from '@/i18n/keys';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { PagesTab } from '../left-panel/design-panel/page-tab';
import { LibraryPanel } from '.';

export const AUTONOMOUS_SIDE_PANEL_WIDTH = 280;

type SideTab = 'library' | 'pages';

/** Autonomous workspace, left side: the section library (ask the AI to add one) and the app's pages. */
export const AutonomousSidePanel = observer(() => {
    const t = useTranslations();
    const [tab, setTab] = useState<SideTab>('library');

    const tabs: { value: SideTab; label: string; icon: ReactNode }[] = [
        { value: 'library', label: t(transKeys.editor.library.tab), icon: <Icons.Component className="h-3.5 w-3.5" /> },
        { value: 'pages', label: t(transKeys.editor.library.pagesTab), icon: <Icons.File className="h-3.5 w-3.5" /> },
    ];

    return (
        <div
            className="flex h-full flex-col border-r border-border bg-background-secondary"
            style={{ width: AUTONOMOUS_SIDE_PANEL_WIDTH }}
        >
            <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border px-2">
                {tabs.map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        aria-pressed={tab === item.value}
                        onClick={() => setTab(item.value)}
                        className={cn(
                            'flex h-7 items-center gap-1.5 rounded-md px-2.5 text-mini font-medium transition-colors',
                            tab === item.value
                                ? 'bg-background-active text-foreground-primary [&_svg]:text-straw-400'
                                : 'text-foreground-tertiary hover:text-foreground-primary',
                        )}
                    >
                        {item.icon}
                        {item.label}
                    </button>
                ))}
            </div>
            <div className="min-h-0 flex-1">
                {tab === 'library' ? <LibraryPanel draggable={false} /> : <PagesTab />}
            </div>
        </div>
    );
});
