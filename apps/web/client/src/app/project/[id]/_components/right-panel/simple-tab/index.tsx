'use client';

import { htmlTagOf } from '@/utils/react-native';
import { radiusPresetValue } from '@/utils/radius';
import { useEditorEngine } from '@/components/store/editor';
import { Workspace } from '@/components/store/editor/state';
import { transKeys } from '@/i18n/keys';
import { DEFAULT_COLOR_NAME } from '@onlook/constants';
import type { TailwindColor } from '@onlook/models/style';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { Color } from '@onlook/utility';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { readBrandKit } from '@/components/store/editor/code/brand-kit';
import { BRAND_COLOR_IDS, BRAND_COLOR_TOKENS, type BrandKit } from '@/utils/brand-kit';
import { ImageGroup } from './image-group';
import { LinkGroup } from './link-group';
import { FirstTimeTip } from '../../onboarding/first-time-tip';
import { Group, Row, Segmented } from './shared';

/**
 * Simple mode's editing panel (plan D14): plain words and presets instead of CSS. Every control
 * writes a normal style change, so it is undoable and lands in code like any other edit.
 */

const SWATCHES = [
    '#ffffff', '#f4f4f5', '#a1a1aa', '#3f3f46', '#09090b',
    '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#14b8a6',
    '#3b82f6', '#6366f1', '#a855f7', '#ec4899',
];

const TEXT_SIZES = [
    { id: 'small', value: '14px' },
    { id: 'normal', value: '16px' },
    { id: 'large', value: '20px' },
    { id: 'xl', value: '32px' },
    { id: 'huge', value: '48px' },
] as const;

const SPACING = [
    { id: 'none', value: '0px' },
    { id: 'small', value: '8px' },
    { id: 'medium', value: '16px' },
    { id: 'large', value: '32px' },
] as const;

const CORNERS = [
    { id: 'square', value: '0px' },
    { id: 'rounded', value: '8px' },
    { id: 'veryRounded', value: '16px' },
    { id: 'pill', value: '9999px' },
] as const;

const TEXT_TAGS = new Set([
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'a', 'button', 'label', 'li', 'strong', 'em',
    'small', 'blockquote', 'figcaption', 'summary', 'td', 'th',
]);

/** "#3b82f6" → "rgb(59, 130, 246)", the form the browser reports computed colours in. */
function hexToRgb(hex: string): string {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/** A colour the site's theme defines, applied by name so it follows later theme changes. */
interface BrandSwatch {
    key: string;
    color: string;
    hex: string | null;
}

const MAX_BRAND_SWATCHES = 12;

function toBrandSwatch(color: TailwindColor): BrandSwatch {
    let hex: string | null = null;
    try {
        hex = Color.from(color.lightColor).toHex().slice(0, 7).toLowerCase();
    } catch {
        hex = null;
    }
    const suffix = `-${DEFAULT_COLOR_NAME}`;
    const key = color.originalKey.endsWith(suffix) ? color.originalKey.slice(0, -suffix.length) : color.originalKey;
    return { key, color: color.lightColor, hex };
}

function rgbToHex(rgb: string | undefined): string {
    const match = rgb?.match(/\d+/g);
    if (!match || match.length < 3) return '#000000';
    return `#${match.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
}

function Swatches({ current, onPick, onPickBrand, brand, brandLabel, moreLabel, allowNone, noneLabel, customLabel }: {
    current: string | undefined;
    onPick: (value: string) => void;
    onPickBrand: (key: string) => void;
    brand: BrandSwatch[];
    brandLabel: string;
    moreLabel: string;
    allowNone?: boolean;
    noneLabel: string;
    customLabel: string;
}) {
    const isNone = !current || current === 'rgba(0, 0, 0, 0)' || current === 'transparent';
    const currentHex = isNone ? null : rgbToHex(current);
    return (
        <div className="space-y-1.5">
            {brand.length > 0 && (
                <>
                    <p className="text-micro text-foreground-tertiary">{brandLabel}</p>
                    <div className="flex flex-wrap gap-1.5">
                        {brand.map((swatch) => {
                            const active = swatch.hex !== null && swatch.hex === currentHex;
                            return (
                                <button
                                    key={swatch.key}
                                    type="button"
                                    title={swatch.key}
                                    aria-label={swatch.key}
                                    aria-pressed={active}
                                    onClick={() => onPickBrand(swatch.key)}
                                    style={{ backgroundColor: swatch.color }}
                                    className={cn(
                                        'h-6 w-6 rounded-md border border-black/20',
                                        active && 'ring-2 ring-straw-400 ring-offset-1 ring-offset-background',
                                    )}
                                />
                            );
                        })}
                    </div>
                    <p className="text-micro text-foreground-tertiary">{moreLabel}</p>
                </>
            )}
        <div className="flex flex-wrap gap-1.5">
            {allowNone && (
                <button
                    type="button"
                    title={noneLabel}
                    aria-label={noneLabel}
                    aria-pressed={isNone}
                    onClick={() => onPick('transparent')}
                    className={cn(
                        'relative h-6 w-6 overflow-hidden rounded-md border border-border bg-background',
                        isNone && 'ring-2 ring-straw-400 ring-offset-1 ring-offset-background',
                    )}
                >
                    <span className="absolute inset-0 m-auto h-px w-8 -rotate-45 bg-signal-orange" />
                </button>
            )}
            {SWATCHES.map((hex) => {
                const active = !isNone && current === hexToRgb(hex);
                return (
                    <button
                        key={hex}
                        type="button"
                        title={hex}
                        aria-label={hex}
                        aria-pressed={active}
                        onClick={() => onPick(hex)}
                        style={{ backgroundColor: hex }}
                        className={cn(
                            'h-6 w-6 rounded-md border border-black/20',
                            active && 'ring-2 ring-straw-400 ring-offset-1 ring-offset-background',
                        )}
                    />
                );
            })}
            <label
                title={customLabel}
                className="relative flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-dashed border-foreground-tertiary/60 text-foreground-tertiary hover:text-foreground-primary"
            >
                <Icons.Plus className="h-3 w-3" />
                <input
                    type="color"
                    aria-label={customLabel}
                    value={rgbToHex(current)}
                    onChange={(e) => onPick(e.target.value)}
                    className="absolute inset-0 cursor-pointer opacity-0"
                />
            </label>
        </div>
        </div>
    );
}

export const SimpleTab = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const selected = editorEngine.elements.selected[0];
    const computed = editorEngine.style.selectedStyle?.styles.computed ?? {};
    const [kit, setKit] = useState<BrandKit | null>(null);
    const historyLength = editorEngine.history.length;
    // The brand kit's colours come first; sites without one fall back to their Tailwind theme colours.
    const brand: BrandSwatch[] = kit
        ? BRAND_COLOR_IDS.map((id) => ({
              key: BRAND_COLOR_TOKENS[id],
              color: kit.colors[id],
              hex: /^#[0-9a-f]{6}$/i.test(kit.colors[id]) ? kit.colors[id].toLowerCase() : null,
          }))
        : Object.values(editorEngine.theme.colorGroups).flat().slice(0, MAX_BRAND_SWATCHES).map(toBrandSwatch);

    useEffect(() => {
        let cancelled = false;
        // History counts a change before its file is written: read the kit back a moment later.
        const timer = setTimeout(() => {
            void readBrandKit(editorEngine).then((found) => {
                if (!cancelled) setKit(found);
            });
        }, 800);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [editorEngine, historyLength]);

    useEffect(() => {
        // Sites without a brand kit: read their theme colours so the swatches can still offer them.
        if (!kit) void editorEngine.theme.scanConfig();
    }, [editorEngine.theme, kit]);

    if (!selected) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground-tertiary">
                    <Icons.CursorArrow className="h-4 w-4" />
                </span>
                <p className="text-small font-medium text-foreground-primary">{t(transKeys.editor.simple.emptyTitle)}</p>
                <p className="text-mini text-foreground-tertiary">{t(transKeys.editor.simple.emptyDescription)}</p>
            </div>
        );
    }

    const set = (prop: string, value: string) => editorEngine.style.update(prop, value);
    const tag = htmlTagOf(selected);
    const isText = TEXT_TAGS.has(tag);
    const swatchLabels = {
        brandLabel: t(transKeys.editor.simple.brandColours),
        moreLabel: t(transKeys.editor.simple.moreColours),
        noneLabel: t(transKeys.editor.simple.none),
        customLabel: t(transKeys.editor.simple.custom),
    };
    const matchPreset = <T extends string>(presets: readonly { id: T; value: string }[], current: string | undefined) =>
        presets.find((p) => p.value === current)?.id ?? null;

    return (
        <div className="pb-6">
            <FirstTimeTip id="edit" className="mx-3 mt-3" />
            {tag === 'img' && <ImageGroup element={selected} />}
            {(tag === 'a' || tag === 'button') && <LinkGroup element={selected} />}
            {isText && (
                <Group title={t(transKeys.editor.simple.text)}>
                    <Row label={t(transKeys.editor.simple.textColour)}>
                        <Swatches
                            current={computed.color}
                            onPick={(v) => set('color', v)}
                            onPickBrand={(key) => editorEngine.style.updateCustom('color', key)}
                            brand={brand}
                            {...swatchLabels}
                        />
                    </Row>
                    <Row label={t(transKeys.editor.simple.size)}>
                        <Segmented
                            options={TEXT_SIZES.map((s) => ({ id: s.id, label: t(transKeys.editor.simple.sizes[s.id]) }))}
                            active={matchPreset(TEXT_SIZES, computed.fontSize)}
                            onPick={(id) => set('fontSize', TEXT_SIZES.find((s) => s.id === id)!.value)}
                        />
                    </Row>
                    <Row label={t(transKeys.editor.simple.style)}>
                        <Segmented
                            options={[
                                { id: 'regular', label: t(transKeys.editor.simple.regular) },
                                { id: 'bold', label: <span className="font-bold">{t(transKeys.editor.simple.bold)}</span> },
                            ]}
                            active={Number(computed.fontWeight) >= 600 ? 'bold' : 'regular'}
                            onPick={(id) => set('fontWeight', id === 'bold' ? '700' : '400')}
                        />
                    </Row>
                    <Row label={t(transKeys.editor.simple.align)}>
                        <Segmented
                            options={[
                                { id: 'left', label: <Icons.TextAlignLeft className="h-3.5 w-3.5" />, title: t(transKeys.editor.simple.alignLeft) },
                                { id: 'center', label: <Icons.TextAlignCenter className="h-3.5 w-3.5" />, title: t(transKeys.editor.simple.alignCenter) },
                                { id: 'right', label: <Icons.TextAlignRight className="h-3.5 w-3.5" />, title: t(transKeys.editor.simple.alignRight) },
                            ]}
                            active={
                                computed.textAlign === 'center' || computed.textAlign === 'right'
                                    ? computed.textAlign
                                    : 'left'
                            }
                            onPick={(id) => set('textAlign', id)}
                        />
                    </Row>
                </Group>
            )}

            <Group title={t(transKeys.editor.simple.box)}>
                <Row label={t(transKeys.editor.simple.background)}>
                    <Swatches
                        allowNone
                        current={computed.backgroundColor}
                        onPick={(v) => set('backgroundColor', v)}
                        onPickBrand={(key) => editorEngine.style.updateCustom('backgroundColor', key)}
                        brand={brand}
                        {...swatchLabels}
                    />
                </Row>
                <Row label={t(transKeys.editor.simple.spaceInside)}>
                    <Segmented
                        options={SPACING.map((s) => ({ id: s.id, label: t(transKeys.editor.simple.spacing[s.id]) }))}
                        active={computed.paddingTop === computed.paddingLeft ? matchPreset(SPACING, computed.paddingTop) : null}
                        onPick={(id) => set('padding', SPACING.find((s) => s.id === id)!.value)}
                    />
                </Row>
                <Row label={t(transKeys.editor.simple.spaceOutside)}>
                    <Segmented
                        options={SPACING.map((s) => ({ id: s.id, label: t(transKeys.editor.simple.spacing[s.id]) }))}
                        active={computed.marginTop === computed.marginBottom ? matchPreset(SPACING, computed.marginTop) : null}
                        onPick={(id) => {
                            const value = SPACING.find((s) => s.id === id)!.value;
                            // Vertical space only: horizontal margins usually centre things and must stay.
                            editorEngine.style.updateMultiple({ marginTop: value, marginBottom: value });
                        }}
                    />
                </Row>
                <Row label={t(transKeys.editor.simple.corners)}>
                    <Segmented
                        options={CORNERS.map((c) => ({ id: c.id, label: t(transKeys.editor.simple.cornerOptions[c.id]) }))}
                        active={matchPreset(CORNERS, radiusPresetValue(computed.borderRadius))}
                        onPick={(id) => set('borderRadius', CORNERS.find((c) => c.id === id)!.value)}
                    />
                </Row>
            </Group>

            <div className="space-y-2 px-3 py-3">
                <p className="text-micro text-foreground-tertiary">{t(transKeys.editor.simple.moreControl)}</p>
                <button
                    type="button"
                    onClick={() => (editorEngine.state.workspace = Workspace.ADVANCED)}
                    className="text-mini font-medium text-straw-400 underline-offset-4 hover:underline"
                >
                    {t(transKeys.editor.simple.openAdvanced)}
                </button>
            </div>
        </div>
    );
});
