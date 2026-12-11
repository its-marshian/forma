import { useEditorEngine } from '@/components/store/editor';
import { trackJourney } from '@/utils/analytics/journey';
import { readBrandKit, writeBrandKit } from '@/components/store/editor/code/brand-kit';
import { transKeys } from '@/i18n/keys';
import {
    BRAND_COLOR_IDS,
    BRAND_PRESET_IDS,
    CORNER_IDS,
    FONT_PAIR_IDS,
    fontPairLabel,
    presetKit,
    STYLE_IDS,
    STYLES,
    type BrandColorId,
    type BrandKit,
} from '@/utils/brand-kit';
import { DEFAULT_IMAGE_DIRECTORY } from '@onlook/constants';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { cn } from '@onlook/ui/utils';
import { isImageFile, sanitizeFilename } from '@onlook/utility';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { askAi, Segmented } from '../right-panel/simple-tab/shared';

const COMMIT_DELAY_MS = 500;
/** History counts a change before its file is written, so wait a moment before reading it back. */
const REREAD_DELAY_MS = 800;
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="space-y-2 border-b border-border px-3 py-3">
            <h4 className="text-micro font-semibold uppercase tracking-wide text-foreground-tertiary">{title}</h4>
            {children}
        </div>
    );
}

/** Simple mode's Brand tab: the site's colours, fonts, corners and logo, set once (plan 2B item 4). */
export const BrandPanel = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const [kit, setKit] = useState<BrandKit | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const logoInput = useRef<HTMLInputElement>(null);
    const saving = useRef(false);
    const historyLength = editorEngine.history.length;

    // Re-read after every change, including undo and redo, so the panel matches the code.
    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(
            () => {
                void readBrandKit(editorEngine)
                    .then((found) => {
                        if (!cancelled && !saving.current) setKit(found);
                    })
                    .finally(() => {
                        if (!cancelled) setLoading(false);
                    });
            },
            loading ? 0 : REREAD_DELAY_MS,
        );
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // `loading` only picks the first delay; re-reading is driven by history changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editorEngine, historyLength]);

    useEffect(() => () => {
        if (commitTimer.current) clearTimeout(commitTimer.current);
    }, []);

    const save = async (next: BrandKit) => {
        setKit(next);
        saving.current = true;
        try {
            const written = await writeBrandKit(editorEngine, next);
            if (!written) toast.error(t(transKeys.editor.brand.noStylesheet));
            else trackJourney('brand_applied');
        } catch (error) {
            console.error('Failed to save brand kit', error);
            toast.error(t(transKeys.editor.brand.failed));
        } finally {
            saving.current = false;
        }
    };

    /** Colour pickers fire on every drag step: show it at once, write once the person stops. */
    const changeColor = (id: BrandColorId, value: string) => {
        if (!kit) return;
        const next = { ...kit, colors: { ...kit.colors, [id]: value } };
        setKit(next);
        if (commitTimer.current) clearTimeout(commitTimer.current);
        commitTimer.current = setTimeout(() => void save(next), COMMIT_DELAY_MS);
    };

    const uploadLogo = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/') || !isImageFile(file.name)) {
            toast.error(t(transKeys.editor.simple.image.notImage));
            return;
        }
        if (file.size > MAX_LOGO_BYTES) {
            toast.error(t(transKeys.editor.brand.logoTooLarge));
            return;
        }
        setBusy(true);
        try {
            const extension = sanitizeFilename(file.name).split('.').pop() ?? 'png';
            const name = `logo.${extension}`;
            await editorEngine.fileSystem.writeFile(
                `${DEFAULT_IMAGE_DIRECTORY}/${name}`,
                new Uint8Array(await file.arrayBuffer()),
            );
            await askAi(editorEngine, t(transKeys.editor.brand.logoPrompt, { file: `/${name}` }));
        } catch (error) {
            console.error('Failed to upload logo', error);
            toast.error(t(transKeys.editor.brand.failed));
        } finally {
            setBusy(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center text-foreground-tertiary">
                <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
            </div>
        );
    }

    if (!kit) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground-tertiary">
                    <Icons.Brand className="h-4 w-4" />
                </span>
                <p className="text-small font-medium text-foreground-primary">{t(transKeys.editor.brand.emptyTitle)}</p>
                <p className="text-mini text-foreground-tertiary">{t(transKeys.editor.brand.emptyDescription)}</p>
                <button
                    type="button"
                    onClick={() => void save(presetKit('modern'))}
                    className="mt-1 h-8 rounded-lg bg-foreground-primary px-4 text-mini font-medium text-background-primary hover:opacity-90"
                >
                    {t(transKeys.editor.brand.setUp)}
                </button>
            </div>
        );
    }

    return (
        <div className="h-full overflow-y-auto pb-6">
            <p className="px-3 pt-3 text-mini text-foreground-tertiary">{t(transKeys.editor.brand.description)}</p>

            <Section title={t(transKeys.editor.brand.looks)}>
                <div className="grid grid-cols-3 gap-1.5">
                    {BRAND_PRESET_IDS.map((id) => {
                        const preset = presetKit(id);
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => void save(preset)}
                                className="flex flex-col items-center gap-1 rounded-lg border border-border p-1.5 hover:border-straw-400"
                            >
                                <span className="flex h-4 w-full overflow-hidden rounded" style={{ backgroundColor: preset.colors.surface }}>
                                    <span className="w-1/2" style={{ backgroundColor: preset.colors.brand }} />
                                    <span className="w-1/4" style={{ backgroundColor: preset.colors.accent }} />
                                </span>
                                <span className="text-micro text-foreground-secondary">{t(transKeys.newSite.vibes[id].name)}</span>
                            </button>
                        );
                    })}
                </div>
            </Section>

            <Section title={t(transKeys.editor.brand.colours)}>
                {BRAND_COLOR_IDS.map((id) => (
                    <label key={id} className="flex items-center gap-2.5">
                        <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md border border-black/20">
                            <span className="absolute inset-0" style={{ backgroundColor: kit.colors[id] }} />
                            <input
                                type="color"
                                aria-label={t(transKeys.editor.brand.colourNames[id])}
                                value={isHex(kit.colors[id]) ? kit.colors[id] : '#000000'}
                                onChange={(e) => changeColor(id, e.target.value)}
                                className="absolute inset-0 cursor-pointer opacity-0"
                            />
                        </span>
                        <span className="flex-1 text-mini text-foreground-primary">{t(transKeys.editor.brand.colourNames[id])}</span>
                        <span className="font-mono text-micro text-foreground-tertiary">{kit.colors[id]}</span>
                    </label>
                ))}
            </Section>

            <Section title={t(transKeys.editor.brand.fonts)}>
                <div className="space-y-1">
                    {FONT_PAIR_IDS.map((id) => (
                        <button
                            key={id}
                            type="button"
                            aria-pressed={kit.fonts === id}
                            onClick={() => void save({ ...kit, fonts: id })}
                            className={cn(
                                'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-mini',
                                kit.fonts === id
                                    ? 'bg-background-active text-foreground-primary'
                                    : 'text-foreground-secondary hover:bg-background-active/60',
                            )}
                        >
                            <span>{t(transKeys.editor.brand.fontPairs[id])}</span>
                            <span className="text-micro text-foreground-tertiary">{fontPairLabel(id)}</span>
                        </button>
                    ))}
                </div>
            </Section>

            <Section title={t(transKeys.editor.brand.corners)}>
                <Segmented
                    options={CORNER_IDS.map((id) => ({ id, label: t(transKeys.editor.brand.cornerOptions[id]) }))}
                    active={kit.corners}
                    onPick={(id) => void save({ ...kit, corners: id })}
                />
            </Section>

            <Section title={t(transKeys.editor.brand.style)}>
                <p className="text-micro text-foreground-tertiary">{t(transKeys.editor.brand.styleHint)}</p>
                <div className="space-y-1">
                    {STYLE_IDS.map((id) => {
                        const tokens = STYLES[id];
                        return (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={kit.style === id}
                                onClick={() => void save({ ...kit, style: id })}
                                className={cn(
                                    'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left',
                                    kit.style === id
                                        ? 'bg-background-active text-foreground-primary'
                                        : 'text-foreground-secondary hover:bg-background-active/60',
                                )}
                            >
                                {/* A tiny card and button drawn in the style: border, shadow, button shape. */}
                                <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded bg-white">
                                    <span
                                        className="flex h-6 w-9 items-end justify-end bg-white p-0.5"
                                        style={{
                                            border: `${tokens.border === '2px' ? 2 : 1}px solid #18181b`,
                                            boxShadow: tokens.shadow.replaceAll('var(--color-ink)', '#18181b').replace('0 0 #0000', 'none'),
                                            borderRadius: 3,
                                        }}
                                    >
                                        <span
                                            className="h-2 w-4 bg-zinc-900"
                                            style={{ borderRadius: tokens.button === 'pill' ? 9999 : tokens.button === 'square' ? 0 : 2 }}
                                        />
                                    </span>
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-mini">{t(transKeys.editor.brand.styleOptions[id])}</span>
                                    <span className="block truncate text-micro text-foreground-tertiary">
                                        {t(transKeys.editor.brand.styleHints[id])}
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </Section>

            <Section title={t(transKeys.editor.brand.logo)}>
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => logoInput.current?.click()}
                    className="flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background text-mini font-medium text-foreground-primary hover:bg-background-active disabled:opacity-60"
                >
                    {busy ? <Icons.LoadingSpinner className="h-3.5 w-3.5 animate-spin" /> : <Icons.Upload className="h-3.5 w-3.5" />}
                    {t(transKeys.editor.brand.uploadLogo)}
                </button>
                <input
                    ref={logoInput}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                        void uploadLogo(e.target.files?.[0]);
                        e.target.value = '';
                    }}
                />
            </Section>

            <div className="space-y-2 px-3 py-3">
                <p className="text-micro text-foreground-tertiary">{t(transKeys.editor.brand.applyHint)}</p>
                <button
                    type="button"
                    onClick={() => void askAi(editorEngine, t(transKeys.editor.brand.applyPrompt))}
                    className="flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-border text-mini font-medium text-foreground-primary hover:bg-background-active"
                >
                    <Icons.Sparkles className="h-3.5 w-3.5" />
                    {t(transKeys.editor.brand.apply)}
                </button>
            </div>
        </div>
    );
});
