'use client';

import { transKeys } from '@/i18n/keys';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { PagesTab } from '../left-panel/design-panel/page-tab';
import { LibraryPanel } from '.';
import { BrandPanel } from './brand-panel';
import { HistoryPanel } from './history-panel';

export const SIMPLE_SIDE_PANEL_WIDTH = 280;

type SideTab = 'library' | 'pages' | 'brand' | 'history';

/** Simple mode, left side: the section library (drag onto a screen, or ask the AI), the pages, the brand kit and the history. */
export const SimpleSidePanel = observer(() => {
    const t = useTranslations();
    const [tab, setTab] = useState<SideTab>('library');

    const tabs: { value: SideTab; label: string; icon: ReactNode }[] = [
        { value: 'library', label: t(transKeys.editor.library.tab), icon: <Icons.Component className="h-3.5 w-3.5" /> },
        { value: 'pages', label: t(transKeys.editor.library.pagesTab), icon: <Icons.File className="h-3.5 w-3.5" /> },
        { value: 'brand', label: t(transKeys.editor.brand.tab), icon: <Icons.Brand className="h-3.5 w-3.5" /> },
        {
            value: 'history',
            label: t(transKeys.editor.history.tab),
            icon: <Icons.CounterClockwiseClock className="h-3.5 w-3.5" />,
        },
    ];

    return (
        <div
            className="flex h-full flex-col border-r border-border bg-background-secondary"
            style={{ width: SIMPLE_SIDE_PANEL_WIDTH }}
        >
            <div className="flex h-10 shrink-0 items-center gap-1 border-b border-border px-2">
                {tabs.map((item) => (
                    <button
                        key={item.value}
                        type="button"
                        aria-pressed={tab === item.value}
                        aria-label={item.label}
                        title={item.label}
                        onClick={() => setTab(item.value)}
                        className={cn(
                            'flex h-7 items-center gap-1.5 rounded-md px-2.5 text-mini font-medium transition-colors',
                            tab === item.value
                                ? 'bg-background-active text-foreground-primary [&_svg]:text-straw-400'
                                : 'text-foreground-tertiary hover:text-foreground-primary',
                        )}
                    >
                        {item.icon}
                        {/* Four tabs don't fit in the panel with every label, so only the open one is named. */}
                        {tab === item.value && item.label}
                    </button>
                ))}
            </div>
            <div className="min-h-0 flex-1">
                {tab === 'library' && <LibraryPanel />}
                {tab === 'pages' && <PagesTab />}
                {tab === 'brand' && <BrandPanel />}
                {tab === 'history' && <HistoryPanel />}
            </div>
        </div>
    );
});
