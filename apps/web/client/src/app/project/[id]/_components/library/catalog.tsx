'use client';

import { useEditorEngine } from '@/components/store/editor';
import { readBrandKitInfo } from '@/components/store/editor/code/brand-kit';
import { RightPanelTab } from '@/components/store/editor/state';
import { transKeys } from '@/i18n/keys';
import { fontsUrl, type BrandKit } from '@/utils/brand-kit';
import { brandPreviewCss } from '@/utils/library/brand-css';
import { brandify } from '@/utils/library/brand-map';
import { loadLibraryBlock, loadLibraryIndex, previewStylesheet } from '@/utils/library/load';
import { searchEntries } from '@/utils/library/search';
import { toHtml } from '@/utils/library/serialize';
import type { LibraryEntry, LibraryIndex } from '@/utils/library/types';
import { ChatType } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LIBRARY_BLOCK_DRAG_TYPE } from './sections';

/** The width pieces are laid out at before being scaled down into a card. */
const PREVIEW_WIDTH = 1100;
const PREVIEW_HEIGHT = 120;
const PAGE_SIZE = 24;

export const GROUP_KEYS = ['starters', 'marketing', 'application', 'templates', 'neobrutalism'] as const;
export type GroupKey = (typeof GROUP_KEYS)[number];

/** The site's brand kit, so previews show pieces as they will look once dropped in. */
const BrandContext = createContext<{ kit: BrandKit; styled: boolean } | null>(null);

const previewDocument = (source: string, body: string, brand: { kit: BrandKit; css: string } | null) =>
    `<!doctype html><html class="font-sans antialiased"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><link rel="stylesheet" href="${previewStylesheet(source)}">${brand ? `<link rel="stylesheet" href="${fontsUrl(brand.kit.fonts)}">` : ''}<style>html,body{margin:0;background:#fff;overflow:hidden}${brand?.css ?? ''}</style></head><body>${body}</body></html>`;

/** The piece's markup as a preview document, loaded once `enabled` turns true. */
function useBlockHtml(entry: LibraryEntry, enabled: boolean) {
    const brand = useContext(BrandContext);
    const [html, setHtml] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    // Another piece: drop the old picture at once. A brand change keeps it until the new one is ready.
    useEffect(() => setHtml(null), [entry]);
    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        setFailed(false);
        loadLibraryBlock(entry)
            .then(async (node) => {
                if (!node) return !cancelled && setFailed(true);
                const piece = brand ? brandify(node, false, brand.styled) : node;
                const css = brand ? await brandPreviewCss(brand.kit, piece) : '';
                if (!cancelled) setHtml(previewDocument(entry.source, toHtml(piece), brand ? { kit: brand.kit, css } : null));
            })
            .catch(() => !cancelled && setFailed(true));
        return () => {
            cancelled = true;
        };
    }, [enabled, entry, brand]);
    return { html, failed };
}

/** The site's kit, read again after every change so the previews follow the Brand panel and undo. */
function useSiteBrand() {
    const editorEngine = useEditorEngine();
    const [brand, setBrand] = useState<{ kit: BrandKit; styled: boolean } | null>(null);
    const historyLength = editorEngine.history.length;
    useEffect(() => {
        let cancelled = false;
        // History counts a change before its file is written, so wait a moment before reading.
        const timer = setTimeout(() => {
            void readBrandKitInfo(editorEngine)
                .then((found) => {
                    if (cancelled) return;
                    setBrand((current) => (JSON.stringify(current) === JSON.stringify(found) ? current : found));
                })
                .catch((error) => console.warn('Could not read the brand kit for previews', error));
        }, 800);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [editorEngine, historyLength]);
    return brand;
}

/** The width of an element, kept up to date. */
function useWidth(box: React.RefObject<HTMLElement | null>) {
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const element = box.current;
        if (!element) return;
        const resize = new ResizeObserver(() => setWidth(element.clientWidth));
        resize.observe(element);
        setWidth(element.clientWidth);
        return () => resize.disconnect();
    }, [box]);
    return width;
}

/** A piece drawn small. Its markup loads only once the card is on screen, and nothing in it can run. */
const Preview = ({ entry, label }: { entry: LibraryEntry; label: string }) => {
    const box = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    const scale = Math.max(useWidth(box), 1) / PREVIEW_WIDTH;
    const { html, failed } = useBlockHtml(entry, visible);

    useEffect(() => {
        const element = box.current;
        if (!element) return;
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
        return () => intersect.disconnect();
    }, []);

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

/**
 * The whole piece, scaled to the width it's given (it is laid out at desktop width, so you see it
 * as it would look on a laptop). `maxHeight` crops tall pieces; without it the box grows to fit.
 */
const FullPreview = ({ entry, label, maxHeight, className }: { entry: LibraryEntry; label: string; maxHeight?: number; className?: string }) => {
    const box = useRef<HTMLDivElement>(null);
    const width = useWidth(box);
    const scale = Math.max(width, 1) / PREVIEW_WIDTH;
    const { html, failed } = useBlockHtml(entry, true);
    const [natural, setNatural] = useState(0);
    useEffect(() => setNatural(0), [entry]);

    const measure = useCallback((frame: HTMLIFrameElement) => {
        const height = frame.contentDocument?.documentElement.scrollHeight;
        if (height) setNatural(height);
    }, []);

    const shown = natural ? Math.min(natural * scale, maxHeight ?? Infinity) : 160;
    return (
        <div
            ref={box}
            className={cn('relative overflow-hidden rounded-md border border-border bg-white', className)}
            style={{ height: shown }}
        >
            {html ? (
                <iframe
                    title={label}
                    srcDoc={html}
                    sandbox="allow-same-origin"
                    tabIndex={-1}
                    onLoad={(e) => measure(e.currentTarget)}
                    className="pointer-events-none absolute left-0 top-0 border-0 bg-white"
                    style={{
                        width: PREVIEW_WIDTH,
                        height: natural || 600,
                        transform: `scale(${scale})`,
                        transformOrigin: 'top left',
                    }}
                />
            ) : failed ? (
                <div className="flex h-full items-center justify-center text-foreground-tertiary">
                    <Icons.CrossCircled className="h-4 w-4" />
                </div>
            ) : (
                <div className="h-full w-full animate-pulse bg-background-tertiary/60" />
            )}
        </div>
    );
};

/** "Implement with AI": the AI reads the piece from the library and builds it into the page, in the site's style. */
function useImplement(entry: LibraryEntry) {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const implement = async () => {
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
    return { busy: editorEngine.chat.isStreaming, implement };
}

const startDrag = (e: React.DragEvent, entry: LibraryEntry) => {
    e.dataTransfer.setData(LIBRARY_BLOCK_DRAG_TYPE, entry.id);
    e.dataTransfer.effectAllowed = 'copy';
};

const HOVER_DELAY_MS = 350;
const HOVER_WIDTH = 560;
const HOVER_MAX_HEIGHT = 420;

/** A larger look at a piece beside the panel while the pointer rests on its card. */
const HoverPreview = ({ entry, anchor }: { entry: LibraryEntry; anchor: DOMRect }) => {
    const t = useTranslations();
    const left = anchor.right + 12;
    const width = Math.min(HOVER_WIDTH, window.innerWidth - left - 16);
    if (width < 280) return null;
    const top = Math.max(12, Math.min(anchor.top, window.innerHeight - HOVER_MAX_HEIGHT - 80));
    return createPortal(
        <div
            className="pointer-events-none fixed z-[100] rounded-lg border border-border bg-background-secondary p-2 shadow-xl"
            style={{ left, top, width }}
        >
            <FullPreview entry={entry} label={t(transKeys.editor.library.previewOf, { name: entry.name })} maxHeight={HOVER_MAX_HEIGHT} />
            <p className="mt-1.5 truncate px-0.5 text-micro text-foreground-secondary">
                {entry.name} · {entry.categoryLabel}
            </p>
        </div>,
        document.body,
    );
};

const Card = observer(
    ({ entry, onOpen, onHover }: { entry: LibraryEntry; onOpen: () => void; onHover: (anchor: HTMLElement | null) => void }) => {
        const t = useTranslations();
        const { busy, implement } = useImplement(entry);
        const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
        const clear = () => {
            if (timer.current) clearTimeout(timer.current);
            timer.current = null;
        };
        useEffect(() => clear, []);

        return (
            <div
                role="button"
                tabIndex={0}
                aria-label={t(transKeys.editor.library.openPiece, { name: entry.name })}
                draggable
                onClick={onOpen}
                onKeyDown={(e) => {
                    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onOpen();
                    }
                }}
                onMouseEnter={(e) => {
                    clear();
                    const card = e.currentTarget;
                    timer.current = setTimeout(() => onHover(card), HOVER_DELAY_MS);
                }}
                onMouseLeave={() => {
                    clear();
                    onHover(null);
                }}
                onDragStart={(e) => {
                    clear();
                    onHover(null);
                    startDrag(e, entry);
                }}
                className="group cursor-pointer rounded-lg border border-border bg-background-secondary p-2 transition-colors hover:border-foreground-tertiary/50 focus-visible:border-foreground-tertiary focus-visible:outline-none active:cursor-grabbing"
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
                        onClick={(e) => {
                            e.stopPropagation();
                            void implement();
                        }}
                        className="flex h-6 shrink-0 items-center gap-1 rounded-md border border-border px-2 text-micro font-medium text-foreground-secondary transition-colors hover:bg-background-tertiary hover:text-foreground-primary disabled:opacity-50"
                    >
                        <Icons.Sparkles className="h-3 w-3" />
                        {t(transKeys.editor.library.askAi)}
                    </button>
                </div>
            </div>
        );
    },
);

/** One piece, big: look it over, then drag it onto the page or have the AI build it in. */
const Detail = observer(
    ({ entry, position, total, onBack, onStep }: { entry: LibraryEntry; position: number; total: number; onBack: () => void; onStep: (by: number) => void }) => {
        const t = useTranslations();
        const { busy, implement } = useImplement(entry);
        return (
            <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center gap-1 border-b border-border px-2 py-2">
                    <button
                        type="button"
                        onClick={onBack}
                        className="flex h-7 items-center gap-1 rounded-md px-1.5 text-micro font-medium text-foreground-secondary hover:bg-background-tertiary hover:text-foreground-primary"
                    >
                        <Icons.ArrowLeft className="h-3.5 w-3.5" />
                        {t(transKeys.editor.library.back)}
                    </button>
                    <span className="ml-auto text-micro text-foreground-tertiary">
                        {t(transKeys.editor.library.position, { current: String(position + 1), total: String(total) })}
                    </span>
                    <button
                        type="button"
                        aria-label={t(transKeys.editor.library.previous)}
                        disabled={position === 0}
                        onClick={() => onStep(-1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-foreground-secondary hover:bg-background-tertiary disabled:opacity-30"
                    >
                        <Icons.ChevronRight className="h-3.5 w-3.5 rotate-180" />
                    </button>
                    <button
                        type="button"
                        aria-label={t(transKeys.editor.library.next)}
                        disabled={position >= total - 1}
                        onClick={() => onStep(1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-foreground-secondary hover:bg-background-tertiary disabled:opacity-30"
                    >
                        <Icons.ChevronRight className="h-3.5 w-3.5" />
                    </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-3">
                    <div>
                        <h4 className="text-small font-semibold text-foreground-primary">{entry.name}</h4>
                        <p className="text-micro text-foreground-tertiary">{entry.categoryLabel}</p>
                    </div>

                    {/* The piece itself is the drag handle. */}
                    <div
                        draggable
                        onDragStart={(e) => startDrag(e, entry)}
                        className="cursor-grab rounded-lg border border-border bg-background-secondary p-2 active:cursor-grabbing"
                    >
                        <FullPreview entry={entry} label={t(transKeys.editor.library.previewOf, { name: entry.name })} />
                    </div>

                    <div className="space-y-1.5">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => void implement()}
                            className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-foreground-primary text-mini font-medium text-background-primary hover:opacity-90 disabled:opacity-50"
                        >
                            <Icons.Sparkles className="h-3.5 w-3.5" />
                            {t(transKeys.editor.library.implementWithAi)}
                        </button>
                        <p className="text-center text-micro text-foreground-tertiary">{t(transKeys.editor.library.dragHint)}</p>
                    </div>

                    {entry.needsScript && (
                        <p className="rounded-md bg-amber-400/10 p-2 text-micro text-amber-400">{t(transKeys.editor.library.needsWiringDetail)}</p>
                    )}
                    <p className="text-micro text-foreground-tertiary">{t(transKeys.editor.library.credit)}</p>
                </div>
            </div>
        );
    },
);

/** The search box, group chips and category menu, and the list of pieces they select. */
export const Catalog = observer(({ group, onGroupChange, starters }: { group: GroupKey; onGroupChange: (group: GroupKey) => void; starters: React.ReactNode }) => {
    const t = useTranslations();
    const brand = useSiteBrand();
    const [index, setIndex] = useState<LibraryIndex | null>(null);
    const [failed, setFailed] = useState(false);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('');
    const [shown, setShown] = useState(PAGE_SIZE);
    const [openId, setOpenId] = useState<string | null>(null);
    const [hover, setHover] = useState<{ entry: LibraryEntry; anchor: DOMRect } | null>(null);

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
    const openIndex = openId ? results.findIndex((entry) => entry.id === openId) : -1;
    const opened = openIndex >= 0 ? results[openIndex] : null;

    // Leaving the list (or scrolling it) ends a hover preview.
    useEffect(() => {
        if (opened) setHover(null);
    }, [opened]);

    return (
        <BrandContext.Provider value={brand}>
        {opened && (
            <Detail
                entry={opened}
                position={openIndex}
                total={results.length}
                onBack={() => setOpenId(null)}
                onStep={(by) => setOpenId(results[openIndex + by]?.id ?? openId)}
            />
        )}
        {/* Kept mounted (just hidden) behind the detail, so going back keeps your place and the loaded previews. */}
        <div className={cn('min-h-0 flex-1 flex-col', opened ? 'hidden' : 'flex')}>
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

            <div className="flex-1 space-y-2 overflow-y-auto p-2" onScroll={() => setHover(null)}>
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
                            <Card
                                key={entry.id}
                                entry={entry}
                                onOpen={() => {
                                    setHover(null);
                                    setOpenId(entry.id);
                                }}
                                onHover={(anchor) => setHover(anchor ? { entry, anchor: anchor.getBoundingClientRect() } : null)}
                            />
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
        {hover && !opened && <HoverPreview entry={hover.entry} anchor={hover.anchor} />}
        </BrandContext.Provider>
    );
});
