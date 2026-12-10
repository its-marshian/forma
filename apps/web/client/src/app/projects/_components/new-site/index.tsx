'use client';

import { useCreateBlankProject } from '@/hooks/use-create-blank-project';
import { transKeys } from '@/i18n/keys';
import { MessageContextType, type ImageMessageContext } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@onlook/ui/dialog';
import { Icons } from '@onlook/ui/icons';
import { Input } from '@onlook/ui/input';
import { toast } from '@onlook/ui/sonner';
import { Textarea } from '@onlook/ui/textarea';
import { cn } from '@onlook/ui/utils';
import { compressImageInBrowser } from '@onlook/utility';
import {
    brandKitCss,
    CORNER_IDS,
    FONT_PAIR_IDS,
    fontPairLabel,
    presetKit,
    type BrandKit,
} from '@/utils/brand-kit';
import { useTranslations } from 'next-intl';
import { AppWindow, Globe, Smartphone } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
    ALL_MOBILE_SCREENS,
    ALL_PAGES,
    ALL_SCREENS,
    APP_TYPES,
    MOBILE_TYPES,
    PROJECT_KINDS,
    SITE_TYPES,
    VIBES,
    pagePath,
    type AppTypeId,
    type MobileTypeId,
    type ProjectKind,
    type SitePageId,
    type SiteTypeId,
    type VibeId,
} from './site-types';
import { useCreateSite } from './use-create-site';

const MAX_SCREENSHOT_BYTES = 8 * 1024 * 1024;

/** Accepts "example.com" as well as full addresses; returns null when it isn't a web address. */
function normaliseUrl(value: string): string | null {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
        const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
        return url.hostname.includes('.') ? url.toString() : null;
    } catch {
        return null;
    }
}

async function readScreenshot(file: File): Promise<ImageMessageContext> {
    const compressed = await compressImageInBrowser(file);
    const content =
        compressed ||
        (await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () =>
                typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Failed to read file'));
            reader.onerror = reject;
            reader.readAsDataURL(file);
        }));
    return {
        type: MessageContextType.IMAGE,
        source: 'external',
        content,
        displayName: file.name,
        mimeType: file.type,
        id: uuidv4(),
    };
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
    return (
        <section className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-small font-medium text-foreground-primary">{title}</h3>
                {hint && <span className="text-micro text-foreground-tertiary">{hint}</span>}
            </div>
            {children}
        </section>
    );
}

function Chip({ active, onClick, disabled, children }: { active: boolean; onClick: () => void; disabled?: boolean; children: ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'rounded-full border px-3 py-1.5 text-mini font-medium transition-colors disabled:cursor-default',
                active
                    ? 'border-straw-400/70 bg-straw-400/10 text-foreground-primary'
                    : 'border-border text-foreground-secondary hover:border-foreground-tertiary/60 hover:text-foreground-primary',
            )}
        >
            {children}
        </button>
    );
}

const KIND_ICONS: Record<ProjectKind, typeof Globe> = {
    website: Globe,
    webApp: AppWindow,
    mobileApp: Smartphone,
};

/**
 * "New project": first what kind of thing it is (website, web app, mobile app), then a short
 * brief (type, name, pages or screens, vibe, inspiration) that the AI turns into a complete
 * project, instead of opening an empty starter page.
 */
export function NewSiteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const t = useTranslations();
    const { createSite, isCreating } = useCreateSite();
    const { handleStartBlankProject, isCreatingProject: isCreatingBlank } = useCreateBlankProject();

    const [kind, setKind] = useState<ProjectKind | null>(null);
    const [siteType, setSiteType] = useState<SiteTypeId | null>(null);
    const [appType, setAppType] = useState<AppTypeId | null>(null);
    const [mobileType, setMobileType] = useState<MobileTypeId | null>(null);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [pages, setPages] = useState<SitePageId[]>([]);
    const [vibe, setVibe] = useState<VibeId>('modern');
    const [reference, setReference] = useState('');
    const [screenshot, setScreenshot] = useState<ImageMessageContext | null>(null);
    // The brand kit starts from the chosen look; once the person changes it, the look stops overriding it.
    const [brand, setBrand] = useState<BrandKit>(() => presetKit('modern'));
    const [brandTouched, setBrandTouched] = useState(false);
    const [brandFromInspiration, setBrandFromInspiration] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const referenceUrl = normaliseUrl(reference);
    const referenceInvalid = reference.trim().length > 0 && !referenceUrl;
    const busy = isCreating || isCreatingBlank;
    const isApp = kind === 'webApp';
    const isMobile = kind === 'mobileApp';
    const type = isMobile ? mobileType : isApp ? appType : siteType;
    const typeKeys = isMobile
        ? mobileType && transKeys.newSite.mobileTypes[mobileType]
        : isApp
          ? appType && transKeys.newSite.appTypes[appType]
          : siteType && transKeys.newSite.types[siteType];
    const typeOptions: { id: SiteTypeId | AppTypeId | MobileTypeId; emoji: string; pages: SitePageId[] }[] = isMobile
        ? MOBILE_TYPES
        : isApp
          ? APP_TYPES
          : SITE_TYPES;
    const pageOptions = isMobile ? ALL_MOBILE_SCREENS : isApp ? ALL_SCREENS : ALL_PAGES;
    const canBuild = !!typeKeys && name.trim().length > 0 && pages.length > 0 && !referenceInvalid && !busy;

    const pickVibe = (id: VibeId) => {
        setVibe(id);
        if (!brandTouched) setBrand(presetKit(id));
    };

    const changeBrand = (next: BrandKit) => {
        setBrand(next);
        setBrandTouched(true);
    };

    const pickKind = (next: ProjectKind | null) => {
        setKind(next);
        setSiteType(null);
        setAppType(null);
        setMobileType(null);
        setPages([]);
    };

    const pickType = (id: SiteTypeId | AppTypeId | MobileTypeId) => {
        const match = typeOptions.find((option) => option.id === id);
        if (!match) return;
        if (isMobile) setMobileType(match.id as MobileTypeId);
        else if (isApp) setAppType(match.id as AppTypeId);
        else setSiteType(match.id as SiteTypeId);
        setPages(match.pages);
    };

    const togglePage = (page: SitePageId) => {
        if (page === 'home') return;
        setPages((current) =>
            current.includes(page)
                ? current.filter((p) => p !== page)
                : pageOptions.filter((p) => p === page || current.includes(p)),
        );
    };

    const handleScreenshot = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/') || file.size > MAX_SCREENSHOT_BYTES) {
            toast.error(t(transKeys.newSite.inspiration.screenshotInvalid));
            return;
        }
        try {
            setScreenshot(await readScreenshot(file));
        } catch (error) {
            console.error('Failed to read screenshot', error);
            toast.error(t(transKeys.newSite.inspiration.screenshotInvalid));
        }
    };

    /** Mobile apps: no web brand kit (it is CSS for websites); the colours go in as plain words. */
    const buildMobileBrief = (): string => {
        if (!typeKeys) return '';
        const lines = [t(transKeys.newSite.mobileBrief.intro, { name: name.trim(), type: t(typeKeys.brief) })];
        if (description.trim()) {
            lines.push(t(transKeys.newSite.brief.about, { description: description.trim() }));
        }
        const pageList = pages.map((p) => `${t(transKeys.newSite.pages[p])} (${pagePath(p)})`).join(', ');
        lines.push(t(transKeys.newSite.mobileBrief.screens, { pages: pageList }));
        lines.push(t(transKeys.newSite.mobileBrief.data));
        lines.push(t(transKeys.newSite.brief.style, { vibe: t(transKeys.newSite.vibes[vibe].brief) }));
        lines.push(
            t(transKeys.newSite.mobileBrief.colors, {
                brand: brand.colors.brand,
                accent: brand.colors.accent,
                corners: t(transKeys.editor.brand.cornerOptions[brand.corners]),
            }),
        );
        if (referenceUrl) lines.push(t(transKeys.newSite.brief.reference, { url: referenceUrl }));
        if (screenshot) lines.push(t(transKeys.newSite.brief.screenshot));
        return lines.join('\n');
    };

    const buildBrief = (): string => {
        if (!typeKeys) return '';
        if (isMobile) return buildMobileBrief();
        const intro = isApp ? transKeys.newSite.appBrief.intro : transKeys.newSite.brief.intro;
        const lines = [t(intro, { name: name.trim(), type: t(typeKeys.brief) })];
        if (description.trim()) {
            lines.push(t(transKeys.newSite.brief.about, { description: description.trim() }));
        }
        const pageList = pages.map((p) => `${t(transKeys.newSite.pages[p])} (${pagePath(p)})`).join(', ');
        lines.push(
            isApp
                ? t(transKeys.newSite.appBrief.screens, { pages: pageList })
                : t(transKeys.newSite.brief.pages, { pages: pageList }),
        );
        if (isApp) lines.push(t(transKeys.newSite.appBrief.data));
        lines.push(t(transKeys.newSite.brief.style, { vibe: t(transKeys.newSite.vibes[vibe].brief) }));
        if (referenceUrl) lines.push(t(transKeys.newSite.brief.reference, { url: referenceUrl }));
        if (screenshot) lines.push(t(transKeys.newSite.brief.screenshot));
        const css = brandKitCss(brand);
        lines.push(
            brandFromInspiration && (referenceUrl || screenshot)
                ? t(transKeys.newSite.brief.brandFromInspiration, { css })
                : t(transKeys.newSite.brief.brand, { css }),
        );
        return lines.join('\n');
    };

    const handleBuild = async () => {
        if (!canBuild || !typeKeys) return;
        const created = await createSite({
            name: name.trim(),
            description: description.trim() || t(typeKeys.name),
            brief: buildBrief(),
            image: screenshot,
            mobileApp: isMobile,
        });
        if (!created) toast.error(t(transKeys.newSite.failed));
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
            <DialogContent className="max-h-[90vh] max-w-2xl gap-0 overflow-hidden p-0">
                <DialogHeader className="border-b border-border px-6 pt-6 pb-4">
                    <DialogTitle className="text-title3">{t(transKeys.newSite.title)}</DialogTitle>
                    <DialogDescription>{t(transKeys.newSite.description)}</DialogDescription>
                </DialogHeader>

                <div className="max-h-[calc(90vh-180px)] space-y-6 overflow-y-auto px-6 py-5">
                    {!kind ? (
                        <Section title={t(transKeys.newSite.kindQuestion)}>
                            <div className="grid gap-3 sm:grid-cols-3">
                                {PROJECT_KINDS.map(({ id, available }) => {
                                    const KindIcon = KIND_ICONS[id];
                                    return (
                                        <button
                                            key={id}
                                            type="button"
                                            disabled={!available}
                                            onClick={() => pickKind(id)}
                                            className={cn(
                                                'group flex flex-col items-start gap-3 rounded-xl border border-border p-4 text-left transition-colors',
                                                available
                                                    ? 'hover:border-straw-400/70 hover:bg-straw-400/5'
                                                    : 'cursor-not-allowed opacity-60',
                                            )}
                                        >
                                            <span className="flex w-full items-center justify-between">
                                                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background-secondary text-foreground-secondary transition-colors group-hover:text-foreground-brand">
                                                    <KindIcon className="h-4 w-4" />
                                                </span>
                                                {!available && (
                                                    <span className="rounded-sm bg-background-tertiary px-1.5 py-px font-mono text-[10px] text-foreground-secondary">
                                                        {t(transKeys.newSite.soon)}
                                                    </span>
                                                )}
                                            </span>
                                            <span>
                                                <span className="block text-small font-medium text-foreground-primary">
                                                    {t(transKeys.newSite.kinds[id].name)}
                                                </span>
                                                <span className="mt-1 block text-mini text-foreground-tertiary">
                                                    {t(transKeys.newSite.kinds[id].description)}
                                                </span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </Section>
                    ) : (
                        <>
                            <div className="flex items-center justify-between rounded-lg border border-border bg-background-secondary px-3 py-2">
                                <span className="flex items-center gap-2 text-mini text-foreground-primary">
                                    {(() => {
                                        const KindIcon = KIND_ICONS[kind];
                                        return <KindIcon className="h-3.5 w-3.5 text-foreground-brand" />;
                                    })()}
                                    {t(transKeys.newSite.kinds[kind].name)}
                                </span>
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => pickKind(null)}
                                    className="text-mini text-foreground-tertiary underline-offset-4 hover:text-foreground-primary hover:underline"
                                >
                                    {t(transKeys.newSite.change)}
                                </button>
                            </div>
                            <Section
                                title={t(
                                    isMobile
                                        ? transKeys.newSite.mobileTypeQuestion
                                        : isApp
                                          ? transKeys.newSite.appTypeQuestion
                                          : transKeys.newSite.typeQuestion,
                                )}
                            >
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {typeOptions.map((option) => (
                                        <button
                                            key={option.id}
                                            type="button"
                                            aria-pressed={type === option.id}
                                            onClick={() => pickType(option.id)}
                                            className={cn(
                                                'flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-colors',
                                                type === option.id
                                                    ? 'border-straw-400/70 bg-straw-400/10'
                                                    : 'border-border hover:border-foreground-tertiary/60 hover:bg-background-secondary',
                                            )}
                                        >
                                            <span aria-hidden className="text-lg leading-none">{option.emoji}</span>
                                            <span className="text-mini font-medium text-foreground-primary">
                                                {t(
                                                    isMobile
                                                        ? transKeys.newSite.mobileTypes[option.id as MobileTypeId].name
                                                        : isApp
                                                          ? transKeys.newSite.appTypes[option.id as AppTypeId].name
                                                          : transKeys.newSite.types[option.id as SiteTypeId].name,
                                                )}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </Section>
                        </>
                    )}

                    {typeKeys && (
                        <>
                            <Section title={t(transKeys.newSite.nameLabel)}>
                                <Input
                                    autoFocus
                                    value={name}
                                    maxLength={60}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder={t(typeKeys.namePlaceholder)}
                                />
                            </Section>

                            <Section
                                title={t(isApp || isMobile ? transKeys.newSite.appAboutLabel : transKeys.newSite.aboutLabel)}
                                hint={t(transKeys.newSite.optional)}
                            >
                                <Textarea
                                    value={description}
                                    maxLength={600}
                                    rows={3}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder={t(typeKeys.aboutPlaceholder)}
                                    className="resize-none"
                                />
                            </Section>

                            <Section
                                title={t(isApp || isMobile ? transKeys.newSite.screensLabel : transKeys.newSite.pagesLabel)}
                                hint={t(transKeys.newSite.pagesHint)}
                            >
                                <div className="flex flex-wrap gap-2">
                                    {pageOptions.map((page) => (
                                        <Chip
                                            key={page}
                                            active={pages.includes(page)}
                                            disabled={page === 'home'}
                                            onClick={() => togglePage(page)}
                                        >
                                            {t(transKeys.newSite.pages[page])}
                                        </Chip>
                                    ))}
                                </div>
                            </Section>

                            <Section title={t(transKeys.newSite.vibeLabel)}>
                                <div className="flex flex-wrap gap-2">
                                    {VIBES.map((id) => (
                                        <Chip key={id} active={vibe === id} onClick={() => pickVibe(id)}>
                                            {t(transKeys.newSite.vibes[id].name)}
                                        </Chip>
                                    ))}
                                </div>
                            </Section>

                            <Section title={t(transKeys.newSite.brand.label)} hint={t(transKeys.newSite.brand.hint)}>
                                <div className="flex flex-wrap items-center gap-4">
                                    {(['brand', 'accent'] as const).map((id) => (
                                        <label key={id} className="flex items-center gap-2 text-mini text-foreground-secondary">
                                            <span className="relative h-7 w-7 overflow-hidden rounded-md border border-black/20">
                                                <span className="absolute inset-0" style={{ backgroundColor: brand.colors[id] }} />
                                                <input
                                                    type="color"
                                                    aria-label={t(transKeys.newSite.brand[id])}
                                                    value={brand.colors[id]}
                                                    onChange={(e) =>
                                                        changeBrand({ ...brand, colors: { ...brand.colors, [id]: e.target.value } })
                                                    }
                                                    className="absolute inset-0 cursor-pointer opacity-0"
                                                />
                                            </span>
                                            {t(transKeys.newSite.brand[id])}
                                        </label>
                                    ))}
                                    {/* Fonts are Google web fonts in the website brand kit; mobile apps use the system font. */}
                                    {!isMobile && (
                                        <select
                                            aria-label={t(transKeys.newSite.brand.fonts)}
                                            value={brand.fonts}
                                            onChange={(e) =>
                                                changeBrand({ ...brand, fonts: e.target.value as BrandKit['fonts'] })
                                            }
                                            className="h-8 rounded-md border border-border bg-background px-2 text-mini text-foreground-primary"
                                        >
                                            {FONT_PAIR_IDS.map((id) => (
                                                <option key={id} value={id}>
                                                    {t(transKeys.editor.brand.fontPairs[id])} · {fontPairLabel(id)}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                    <div className="flex gap-1.5">
                                        {CORNER_IDS.map((id) => (
                                            <Chip
                                                key={id}
                                                active={brand.corners === id}
                                                onClick={() => changeBrand({ ...brand, corners: id })}
                                            >
                                                {t(transKeys.editor.brand.cornerOptions[id])}
                                            </Chip>
                                        ))}
                                    </div>
                                </div>
                            </Section>

                            <Section title={t(transKeys.newSite.inspiration.label)} hint={t(transKeys.newSite.optional)}>
                                <Input
                                    value={reference}
                                    onChange={(e) => setReference(e.target.value)}
                                    placeholder={t(transKeys.newSite.inspiration.urlPlaceholder)}
                                    aria-invalid={referenceInvalid}
                                />
                                {referenceInvalid && (
                                    <p className="text-micro text-signal-orange">{t(transKeys.newSite.inspiration.urlInvalid)}</p>
                                )}
                                {(referenceUrl || screenshot) && (
                                    <label className="flex items-center gap-2 text-mini text-foreground-secondary">
                                        <input
                                            type="checkbox"
                                            checked={brandFromInspiration}
                                            onChange={(e) => setBrandFromInspiration(e.target.checked)}
                                        />
                                        {t(transKeys.newSite.inspiration.useBrand)}
                                    </label>
                                )}
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        void handleScreenshot(e.target.files?.[0]);
                                        e.target.value = '';
                                    }}
                                />
                                {screenshot ? (
                                    <div className="flex items-center gap-3 rounded-lg border border-border p-2">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={screenshot.content} alt="" className="h-12 w-20 rounded object-cover" />
                                        <span className="min-w-0 flex-1 truncate text-mini text-foreground-secondary">
                                            {screenshot.displayName}
                                        </span>
                                        <Button variant="ghost" size="sm" onClick={() => setScreenshot(null)}>
                                            {t(transKeys.newSite.inspiration.remove)}
                                        </Button>
                                    </div>
                                ) : (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="gap-1.5"
                                        onClick={() => fileInputRef.current?.click()}
                                    >
                                        <Icons.Image className="h-3.5 w-3.5" />
                                        {t(transKeys.newSite.inspiration.screenshot)}
                                    </Button>
                                )}
                            </Section>
                        </>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
                    {/* Starting empty is for websites; mobile apps always start from the brief. */}
                    {isMobile ? (
                        <span />
                    ) : (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleStartBlankProject()}
                            className="text-mini text-foreground-tertiary underline-offset-4 transition-colors hover:text-foreground-primary hover:underline disabled:opacity-50"
                        >
                            {isCreatingBlank ? t(transKeys.newSite.creating) : t(transKeys.newSite.blank)}
                        </button>
                    )}
                    <Button onClick={() => void handleBuild()} disabled={!canBuild} className="gap-1.5">
                        {isCreating ? (
                            <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
                        ) : (
                            <Icons.Sparkles className="h-4 w-4" />
                        )}
                        {isCreating
                            ? t(transKeys.newSite.creating)
                            : t(
                                  isMobile
                                      ? transKeys.newSite.buildMobile
                                      : isApp
                                        ? transKeys.newSite.buildApp
                                        : transKeys.newSite.build,
                              )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
