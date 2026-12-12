/**
 * The brand kit (plan 2B item 4): a site's colours, fonts and corner style, stored once as Tailwind
 * v4 design tokens in a marked block of `globals.css`. Everything built with Lathe (the AI, Library
 * sections, the Edit tab) uses the tokens, so changing one value restyles the whole site.
 *
 * Pure helpers only: no editor or file access, so the New website dialog can use them too.
 */

import { DEFAULT_STYLE, isStyleId, STYLES, type StyleId } from './styles';

export { DEFAULT_STYLE, STYLE_IDS, STYLES, type StyleId } from './styles';

export type BrandColorId = 'brand' | 'brandForeground' | 'accent' | 'surface' | 'ink' | 'muted';
export type FontPairId = 'modern' | 'elegant' | 'friendly' | 'classic' | 'bold' | 'minimal' | 'playful';
export type CornerId = 'square' | 'soft' | 'round';

export interface BrandKit {
    colors: Record<BrandColorId, string>;
    fonts: FontPairId;
    corners: CornerId;
    /** The site's feel (borders, shadows, buttons, motion). Kits written before styles existed read as `clean`. */
    style: StyleId;
}

/** Token name (Tailwind class suffix, e.g. `bg-brand`, `text-ink`) for each colour. */
export const BRAND_COLOR_TOKENS: Record<BrandColorId, string> = {
    brand: 'brand',
    brandForeground: 'brand-foreground',
    accent: 'accent',
    surface: 'surface',
    ink: 'ink',
    muted: 'muted',
};

export const BRAND_COLOR_IDS = Object.keys(BRAND_COLOR_TOKENS) as BrandColorId[];

interface FontFamily {
    family: string;
    fallback: string;
}

export const FONT_PAIRS: Record<FontPairId, { heading: FontFamily; body: FontFamily }> = {
    modern: {
        heading: { family: 'Inter', fallback: 'system-ui, sans-serif' },
        body: { family: 'Inter', fallback: 'system-ui, sans-serif' },
    },
    elegant: {
        heading: { family: 'Playfair Display', fallback: 'Georgia, serif' },
        body: { family: 'Lato', fallback: 'system-ui, sans-serif' },
    },
    friendly: {
        heading: { family: 'Poppins', fallback: 'system-ui, sans-serif' },
        body: { family: 'Nunito', fallback: 'system-ui, sans-serif' },
    },
    classic: {
        heading: { family: 'Merriweather', fallback: 'Georgia, serif' },
        body: { family: 'Source Sans 3', fallback: 'system-ui, sans-serif' },
    },
    bold: {
        heading: { family: 'Space Grotesk', fallback: 'system-ui, sans-serif' },
        body: { family: 'Inter', fallback: 'system-ui, sans-serif' },
    },
    minimal: {
        heading: { family: 'DM Sans', fallback: 'system-ui, sans-serif' },
        body: { family: 'DM Sans', fallback: 'system-ui, sans-serif' },
    },
    playful: {
        heading: { family: 'Fredoka', fallback: 'system-ui, sans-serif' },
        body: { family: 'Nunito', fallback: 'system-ui, sans-serif' },
    },
};

export const FONT_PAIR_IDS = Object.keys(FONT_PAIRS) as FontPairId[];

export const CORNER_RADIUS: Record<CornerId, string> = {
    square: '0px',
    soft: '8px',
    round: '16px',
};

export const CORNER_IDS = Object.keys(CORNER_RADIUS) as CornerId[];

/**
 * Type scale per font pair: each heading level is `ratio` times the one below, from a 16 px
 * body. Expressive pairs get a wider ratio (bigger headlines), quiet ones a tighter one.
 */
export const TYPE_SCALES: Record<FontPairId, { ratio: number; headingLeading: number; headingTracking: string }> = {
    modern: { ratio: 1.25, headingLeading: 1.15, headingTracking: '-0.02em' },
    elegant: { ratio: 1.333, headingLeading: 1.15, headingTracking: '-0.01em' },
    friendly: { ratio: 1.25, headingLeading: 1.2, headingTracking: '-0.01em' },
    classic: { ratio: 1.25, headingLeading: 1.2, headingTracking: '0em' },
    bold: { ratio: 1.414, headingLeading: 1.05, headingTracking: '-0.03em' },
    minimal: { ratio: 1.2, headingLeading: 1.2, headingTracking: '-0.01em' },
    playful: { ratio: 1.3, headingLeading: 1.15, headingTracking: '0em' },
};

/** Text tokens, smallest first: `text-small` … `text-display` in Tailwind. */
export const TYPE_STEPS = ['small', 'body', 'h3', 'h2', 'h1', 'display'] as const;
export type TypeStep = (typeof TYPE_STEPS)[number];

const PHONE_MAX_HEADING = 2.75;

/** Screen widths the fluid sizes scale between (phone to laptop), in rem. */
const FLUID_FROM = 24;
const FLUID_TO = 80;
const round = (value: number) => Math.round(value * 1000) / 1000;

/** `clamp()` that grows linearly from `min` on a phone to `max` on a laptop. */
export function fluidSize(minRem: number, maxRem: number): string {
    if (minRem === maxRem) return `${round(minRem)}rem`;
    const slope = (maxRem - minRem) / (FLUID_TO - FLUID_FROM);
    const intercept = minRem - slope * FLUID_FROM;
    return `clamp(${round(minRem)}rem, ${round(intercept)}rem + ${round(slope * 100)}vw, ${round(maxRem)}rem)`;
}

/**
 * Size and line height for each step. Headings shrink on phones (a 61 px display line would
 * wrap word by word on a 390 px screen); body text stays 16 px everywhere.
 */
export function typeScale(pair: FontPairId): Record<TypeStep, { size: string; leading: number }> {
    const { ratio, headingLeading } = TYPE_SCALES[pair];
    // Phones use a gentler ratio, and no heading starts above 2.75rem (44 px).
    const phoneRatio = 1 + (ratio - 1) * 0.6;
    const heading = (power: number) =>
        fluidSize(Math.max(1.25, Math.min(phoneRatio ** power, PHONE_MAX_HEADING)), ratio ** power);
    // 1.15 - 0.05 is 1.0999999999999999 in floating point: keep line heights to two decimals.
    const leading = (value: number) => Math.round(value * 100) / 100;
    return {
        small: { size: `${round(1 / ratio > 0.875 ? 1 / ratio : 0.875)}rem`, leading: 1.5 },
        body: { size: '1rem', leading: 1.65 },
        h3: { size: heading(2), leading: leading(headingLeading + 0.1) },
        h2: { size: heading(3), leading: leading(headingLeading + 0.05) },
        h1: { size: heading(4), leading: leading(headingLeading) },
        display: { size: heading(5), leading: leading(headingLeading - 0.05) },
    };
}

/** Vertical space between page sections (for the default style), and the width page content is centred in. */
export const SECTION_SPACING = fluidSize(...STYLES[DEFAULT_STYLE].section);
export const CONTENT_WIDTH = '72rem';

/** WCAG contrast ratio of two hex colours (#rgb or #rrggbb); null if either isn't hex. */
export function hexContrast(a: string, b: string): number | null {
    const lum = (hex: string) => {
        const match = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
        if (!match) return null;
        const full = match[1]!.length === 3 ? match[1]!.replace(/./g, (c) => c + c) : match[1]!;
        const channels = [0, 2, 4].map((i) => {
            const c = parseInt(full.slice(i, i + 2), 16) / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
    };
    const la = lum(a);
    const lb = lum(b);
    if (la === null || lb === null) return null;
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Colour pairs that people read on, and the WCAG AA ratio each needs. */
export const CONTRAST_PAIRS: { text: BrandColorId; on: BrandColorId; min: number; label: string }[] = [
    { text: 'ink', on: 'surface', min: 4.5, label: 'Text on the page background' },
    { text: 'muted', on: 'surface', min: 4.5, label: 'Secondary text on the page background' },
    { text: 'brandForeground', on: 'brand', min: 4.5, label: 'Button text on the main colour' },
];

/** Pairs in this kit that are hard to read (below WCAG AA). */
export function contrastProblems(kit: BrandKit) {
    return CONTRAST_PAIRS.flatMap((pair) => {
        const ratio = hexContrast(kit.colors[pair.text], kit.colors[pair.on]);
        return ratio !== null && ratio < pair.min ? [{ ...pair, ratio: Math.round(ratio * 100) / 100 }] : [];
    });
}

/** Starting kits, one per look in the New website dialog. */
export const BRAND_PRESETS = {
    modern: {
        colors: { brand: '#2563eb', brandForeground: '#ffffff', accent: '#f59e0b', surface: '#ffffff', ink: '#0f172a', muted: '#64748b' },
        fonts: 'modern',
        corners: 'soft',
        style: 'clean',
    },
    minimal: {
        colors: { brand: '#18181b', brandForeground: '#ffffff', accent: '#a1a1aa', surface: '#fafafa', ink: '#18181b', muted: '#71717a' },
        fonts: 'minimal',
        corners: 'square',
        style: 'editorial',
    },
    premium: {
        colors: { brand: '#b08d57', brandForeground: '#111111', accent: '#e7dcc8', surface: '#111111', ink: '#f5f1ea', muted: '#a8a29e' },
        fonts: 'elegant',
        corners: 'square',
        style: 'editorial',
    },
    playful: {
        colors: { brand: '#be185d', brandForeground: '#ffffff', accent: '#facc15', surface: '#fffbf5', ink: '#1e1b4b', muted: '#6b7280' },
        fonts: 'playful',
        corners: 'round',
        style: 'playful',
    },
    bold: {
        colors: { brand: '#dc2626', brandForeground: '#ffffff', accent: '#111827', surface: '#ffffff', ink: '#111827', muted: '#4b5563' },
        fonts: 'bold',
        corners: 'soft',
        style: 'bold',
    },
    warm: {
        colors: { brand: '#c2410c', brandForeground: '#ffffff', accent: '#65a30d', surface: '#fdf8f3', ink: '#3b2a1e', muted: '#7c6a5c' },
        fonts: 'friendly',
        corners: 'round',
        style: 'soft',
    },
} satisfies Record<string, BrandKit>;

export type BrandPresetId = keyof typeof BRAND_PRESETS;
export const BRAND_PRESET_IDS = Object.keys(BRAND_PRESETS) as BrandPresetId[];

export function presetKit(id: BrandPresetId): BrandKit {
    const preset = BRAND_PRESETS[id];
    return { colors: { ...preset.colors }, fonts: preset.fonts, corners: preset.corners, style: preset.style };
}

const BLOCK_START = '/* lathe:brand start */';
const BLOCK_END = '/* lathe:brand end */';
const FONTS_MARK = '/* lathe:brand-fonts */';

const fontStack = (font: FontFamily) => `"${font.family}", ${font.fallback}`;

/** The Google Fonts stylesheet for a font pair. */
export function fontsUrl(pair: FontPairId): string {
    const families = Array.from(new Set([FONT_PAIRS[pair].heading.family, FONT_PAIRS[pair].body.family]));
    const query = families.map((f) => `family=${f.replace(/ /g, '+')}:wght@400;700`).join('&');
    return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

function fontsImport(pair: FontPairId): string {
    return `@import url("${fontsUrl(pair)}"); ${FONTS_MARK}`;
}

/** The kit's tokens as `--name: value;` declarations (the body of its `@theme` block). */
export function brandThemeDeclarations(kit: BrandKit): string[] {
    const pair = FONT_PAIRS[kit.fonts];
    const scale = typeScale(kit.fonts);
    const style = STYLES[kit.style];
    const radius = CORNER_RADIUS[kit.corners];
    const buttonRadius = style.button === 'pill' ? '9999px' : style.button === 'square' ? '0px' : radius;
    return [
        ...BRAND_COLOR_IDS.map((id) => `--color-${BRAND_COLOR_TOKENS[id]}: ${kit.colors[id]};`),
        `--font-heading: ${fontStack(pair.heading)};`,
        `--font-body: ${fontStack(pair.body)};`,
        `--radius-brand: ${radius};`,
        `--radius-button: ${buttonRadius};`,
        `--border-brand: ${style.border};`,
        `--shadow-brand: ${style.shadow};`,
        `--shadow-brand-lg: ${style.shadowLarge};`,
        `--default-transition-duration: ${style.duration};`,
        `--default-transition-timing-function: ${style.easing};`,
        ...TYPE_STEPS.flatMap((step) => [`--text-${step}: ${scale[step].size};`, `--text-${step}--line-height: ${scale[step].leading};`]),
        `--spacing-section: ${fluidSize(...style.section)};`,
        `--container-site: ${CONTENT_WIDTH};`,
    ];
}

/** The page and heading rules that go with the tokens. */
export function brandBaseCss(kit: BrandKit): string {
    return [
        'body {',
        '    background: var(--color-surface);',
        '    color: var(--color-ink);',
        '    font-family: var(--font-body);',
        '}',
        'h1, h2, h3, h4 {',
        '    font-family: var(--font-heading);',
        `    letter-spacing: ${TYPE_SCALES[kit.fonts].headingTracking};`,
        `    font-weight: ${STYLES[kit.style].headingWeight};`,
        '    text-wrap: balance;',
        '}',
    ].join('\n');
}

/** The CSS block that holds the kit. Edited by Lathe; the AI is told to keep it as is. */
export function buildBrandBlock(kit: BrandKit): string {
    return [
        BLOCK_START,
        `/* style: ${kit.style} */`,
        '@theme {',
        ...brandThemeDeclarations(kit).map((declaration) => `    ${declaration}`),
        '}',
        brandBaseCss(kit),
        BLOCK_END,
    ].join('\n');
}

/** Puts the kit into a stylesheet, replacing any earlier kit. Fonts load from the first line. */
export function applyBrandKit(css: string, kit: BrandKit): string {
    const withoutBlock = removeBrandKit(css);
    return `${fontsImport(kit.fonts)}\n${withoutBlock.trimEnd()}\n\n${buildBrandBlock(kit)}\n`;
}

export function removeBrandKit(css: string): string {
    const lines = css.split('\n').filter((line) => !line.includes(FONTS_MARK));
    let out = lines.join('\n');
    const start = out.indexOf(BLOCK_START);
    const end = out.indexOf(BLOCK_END);
    if (start !== -1 && end > start) {
        out = `${out.slice(0, start).trimEnd()}\n${out.slice(end + BLOCK_END.length).replace(/^\n+/, '\n')}`;
    }
    return out;
}

/** Reads the kit back from a stylesheet, or null when the site has none. */
export function parseBrandKit(css: string): BrandKit | null {
    const start = css.indexOf(BLOCK_START);
    const end = css.indexOf(BLOCK_END);
    if (start === -1 || end < start) return null;
    const block = css.slice(start, end);
    const read = (name: string) => block.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim();

    const colors = {} as Record<BrandColorId, string>;
    for (const id of BRAND_COLOR_IDS) {
        const value = read(`color-${BRAND_COLOR_TOKENS[id]}`);
        if (!value) return null;
        colors[id] = value;
    }
    const heading = read('font-heading')?.match(/"([^"]+)"/)?.[1];
    const body = read('font-body')?.match(/"([^"]+)"/)?.[1];
    const fonts =
        FONT_PAIR_IDS.find((id) => FONT_PAIRS[id].heading.family === heading && FONT_PAIRS[id].body.family === body) ??
        'modern';
    const radius = read('radius-brand');
    const corners = CORNER_IDS.find((id) => CORNER_RADIUS[id] === radius) ?? 'soft';
    const styleName = block.match(/\/\*\s*style:\s*([a-z]+)\s*\*\//)?.[1];
    const style = isStyleId(styleName) ? styleName : DEFAULT_STYLE;
    return { colors, fonts, corners, style };
}

/** "Playfair Display + Lato", for labels. */
export function fontPairLabel(id: FontPairId): string {
    const pair = FONT_PAIRS[id];
    return pair.heading.family === pair.body.family ? pair.heading.family : `${pair.heading.family} + ${pair.body.family}`;
}

/** The fonts import line and the block, as given to the AI in a new site's brief. */
export function brandKitCss(kit: BrandKit): string {
    return `${fontsImport(kit.fonts)}\n\n${buildBrandBlock(kit)}`;
}
