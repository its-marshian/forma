'use client';

import { useEditorEngine } from '@/components/store/editor';
import { RightPanelTab } from '@/components/store/editor/state';
import { transKeys } from '@/i18n/keys';
import { loadLibraryBlock, loadLibraryIndex, PREVIEW_STYLESHEET } from '@/utils/library/load';
import { searchEntries } from '@/utils/library/search';
import { toHtml } from '@/utils/library/serialize';
import type { LibraryEntry, LibraryIndex } from '@/utils/library/types';
import { ChatType } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LIBRARY_BLOCK_DRAG_TYPE } from './sections';

/** The width pieces are laid out at before being scaled down into a card. */
const PREVIEW_WIDTH = 1100;
const PREVIEW_HEIGHT = 120;
const PAGE_SIZE = 24;

export const GROUP_KEYS = ['starters', 'marketing', 'application', 'templates', 'neobrutalism'] as const;
export type GroupKey = (typeof GROUP_KEYS)[number];

const previewDocument = (body: string) =>
    `<!doctype html><html class="font-sans antialiased"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><link rel="stylesheet" href="${PREVIEW_STYLESHEET}"><style>html,body{margin:0;background:#fff;overflow:hidden}</style></head><body>${body}</body></html>`;

/** A piece drawn small. Its markup loads only once the card is on screen, and nothing in it can run. */
const Preview = ({ entry, label }: { entry: LibraryEntry; label: string }) => {
    const box = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    const [scale, setScale] = useState(0.2);
    const [html, setHtml] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const element = box.current;
        if (!element) return;
        const resize = new ResizeObserver(() => setScale(Math.max(element.clientWidth, 1) / PREVIEW_WIDTH));
        resize.observe(element);
        const intersect = new IntersectionObserver(
            ([observed]) => {
                if (observed?.isIntersecting) {
                    setVisible(true);
                    intersect.disconnect();
                }
            },
            { rootMargin: '200px' },
        );
        intersect.observe(element);
        return () => {
            resize.disconnect();
            intersect.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!visible) return;
        let cancelled = false;
        loadLibraryBlock(entry)
            .then((node) => {
                if (cancelled) return;
                if (node) setHtml(previewDocument(toHtml(node)));
                else setFailed(true);
            })
            .catch(() => !cancelled && setFailed(true));
        return () => {
            cancelled = true;
        };
    }, [visible, entry]);

    return (
        <div
            ref={box}
            className="relative overflow-hidden rounded-md border border-border bg-white"
            style={{ height: PREVIEW_HEIGHT }}
        >
            {html ? (
                <iframe
                    title={label}
                    srcDoc={html}
                    // No allow-scripts: nothing in a preview can run. allow-same-origin lets it load the stylesheet.
                    sandbox="allow-same-origin"
                    tabIndex={-1}
                    loading="lazy"
                    className="pointer-events-none absolute left-0 top-0 border-0 bg-white"
                    style={{
                        width: PREVIEW_WIDTH,
                        height: PREVIEW_HEIGHT / scale,
                        transform: `scale(${scale})`,
                        transformOrigin: 'top left',
                    }}
                />
            ) : failed ? (
                <div className="flex h-full items-center justify-center text-micro text-foreground-tertiary">
                    <Icons.CrossCircled className="h-4 w-4" />
                </div>
            ) : (
                <div className="h-full w-full animate-pulse bg-background-tertiary/60" />
            )}
        </div>
    );
};

const Card = observer(({ entry }: { entry: LibraryEntry }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const busy = editorEngine.chat.isStreaming;

    const askAi = async () => {
        editorEngine.state.rightPanelTab = RightPanelTab.CHAT;
        try {
            await editorEngine.chat.sendMessage(
                t(transKeys.editor.library.aiPromptBlock, { name: entry.name, category: entry.categoryLabel, id: entry.id }),
                ChatType.EDIT,
            );
        } catch (error) {
            console.error('Failed to ask AI to add a library piece', error);
            toast.error(t(transKeys.editor.library.aiFailed));
        }
    };

    return (
        <div
            draggable
            onDragStart={(e) => {
                e.dataTransfer.setData(LIBRARY_BLOCK_DRAG_TYPE, entry.id);
                e.dataTransfer.effectAllowed = 'copy';
            }}
            className="group cursor-grab rounded-lg border border-border bg-background-secondary p-2 transition-colors hover:border-foreground-tertiary/50 active:cursor-grabbing"
        >
            <Preview entry={entry} label={t(transKeys.editor.library.previewOf, { name: entry.name })} />
            <div className="mt-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate text-mini font-medium text-foreground-primary" title={entry.name}>
                        {entry.name}
                    </p>
                    <p className="flex items-center gap-1.5 truncate text-micro text-foreground-tertiary">
                        {entry.categoryLabel}
                        {entry.needsScript && (
                            <span
                                title={t(transKeys.editor.library.needsWiringHint)}
                                className="rounded-sm bg-amber-400/15 px-1 text-amber-400"
                            >
                                {t(transKeys.editor.library.needsWiring)}
                            </span>
                        )}
                    </p>
                </div>
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => void askAi()}
                    className="flex h-6 shrink-0 items-center gap-1 rounded-md border border-border px-2 text-micro font-medium text-foreground-secondary transition-colors hover:bg-background-tertiary hover:text-foreground-primary disabled:opacity-50"
                >
                    <Icons.Sparkles className="h-3 w-3" />
                    {t(transKeys.editor.library.askAi)}
                </button>
            </div>
        </div>
    );
});

/** The search box, group chips and category menu, and the list of pieces they select. */
export const Catalog = ({ group, onGroupChange, starters }: { group: GroupKey; onGroupChange: (group: GroupKey) => void; starters: React.ReactNode }) => {
    const t = useTranslations();
    const [index, setIndex] = useState<LibraryIndex | null>(null);
    const [failed, setFailed] = useState(false);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('');
    const [shown, setShown] = useState(PAGE_SIZE);

    const load = () => {
        setFailed(false);
        loadLibraryIndex()
            .then(setIndex)
            .catch(() => setFailed(true));
    };
    useEffect(load, []);

    const searching = query.trim() !== '';
    const groups = GROUP_KEYS.filter((key) => key === 'starters' || index?.groups.includes(key));
    const inGroup = useMemo(
        () => (index ? index.entries.filter((entry) => entry.group === group) : []),
        [index, group],
    );
    const categories = useMemo(() => {
        const seen = new Map<string, string>();
        for (const entry of inGroup) seen.set(entry.category, entry.categoryLabel);
        return [...seen].sort((a, b) => a[1].localeCompare(b[1]));
    }, [inGroup]);
    const results = useMemo(() => {
        if (!index) return [];
        if (searching) return searchEntries(index.entries, query);
        return category ? inGroup.filter((entry) => entry.category === category) : inGroup;
    }, [index, searching, query, inGroup, category]);

    const showStarters = group === 'starters' && !searching;
    const visible = results.slice(0, shown);

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-2 border-b border-border px-2 py-2">
                <div className="relative">
                    <Icons.MagnifyingGlass className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground-tertiary" />
                    <input
                        type="search"
                        value={query}
                        aria-label={t(transKeys.editor.library.searchLabel)}
                        placeholder={t(transKeys.editor.library.searchPlaceholder)}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setShown(PAGE_SIZE);
                        }}
                        className="h-8 w-full rounded-md border border-border bg-background-secondary pl-7 pr-2 text-mini text-foreground-primary placeholder:text-foreground-tertiary focus:border-foreground-tertiary focus:outline-none"
                    />
                </div>
                {!searching && (
                    <div className="flex flex-wrap gap-1" role="tablist">
                        {groups.map((key) => (
                            <button
                                key={key}
                                type="button"
                                role="tab"
                                aria-selected={key === group}
                                onClick={() => {
                                    onGroupChange(key);
                                    setCategory('');
                                    setShown(PAGE_SIZE);
                                }}
                                className={cn(
                                    'rounded-full border px-2.5 py-1 text-micro font-medium transition-colors',
                                    key === group
                                        ? 'border-foreground-primary bg-foreground-primary text-background'
                                        : 'border-border text-foreground-secondary hover:bg-background-tertiary',
                                )}
                            >
                                {t(transKeys.editor.library.groups[key])}
                            </button>
                        ))}
                    </div>
                )}
                {!searching && group !== 'starters' && categories.length > 1 && (
                    <select
                        value={category}
                        aria-label={t(transKeys.editor.library.categoryLabel)}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setShown(PAGE_SIZE);
                        }}
                        className="h-8 w-full rounded-md border border-border bg-background-secondary px-2 text-mini text-foreground-primary focus:border-foreground-tertiary focus:outline-none"
                    >
                        <option value="">{t(transKeys.editor.library.allCategories)}</option>
                        {categories.map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto p-2">
                {showStarters ? (
                    starters
                ) : failed ? (
                    <div className="space-y-2 p-2 text-center text-mini text-foreground-secondary">
                        <p>{t(transKeys.editor.library.loadFailed)}</p>
                        <button type="button" onClick={load} className="rounded-md border border-border px-2 py-1 text-micro hover:bg-background-tertiary">
                            {t(transKeys.editor.library.retry)}
                        </button>
                    </div>
                ) : !index ? (
                    <div className="h-24 animate-pulse rounded-lg bg-background-secondary" />
                ) : results.length === 0 ? (
                    <p className="p-2 text-center text-mini text-foreground-tertiary">{t(transKeys.editor.library.noResults)}</p>
                ) : (
                    <>
                        <p className="px-1 text-micro text-foreground-tertiary">
                            {t(transKeys.editor.library.count, { count: String(results.length) })}
                        </p>
                        {visible.map((entry) => (
                            <Card key={entry.id} entry={entry} />
                        ))}
                        {results.length > shown && (
                            <button
                                type="button"
                                onClick={() => setShown((count) => count + PAGE_SIZE)}
                                className="w-full rounded-md border border-border py-1.5 text-micro font-medium text-foreground-secondary hover:bg-background-tertiary"
                            >
                                {t(transKeys.editor.library.showMore)}
                            </button>
                        )}
                        <p className="px-1 pt-1 text-micro text-foreground-tertiary">{t(transKeys.editor.library.credit)}</p>
                    </>
                )}
            </div>
        </div>
    );
};
