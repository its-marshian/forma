/**
 * The brand kit (plan 2B item 4): a site's colours, fonts and corner style, stored once as Tailwind
 * v4 design tokens in a marked block of `globals.css`. Everything built with Lathe (the AI, Library
 * sections, the Edit tab) uses the tokens, so changing one value restyles the whole site.
 *
 * Pure helpers only: no editor or file access, so the New website dialog can use them too.
 */

export type BrandColorId = 'brand' | 'brandForeground' | 'accent' | 'surface' | 'ink' | 'muted';
export type FontPairId = 'modern' | 'elegant' | 'friendly' | 'classic' | 'bold' | 'minimal' | 'playful';
export type CornerId = 'square' | 'soft' | 'round';

export interface BrandKit {
    colors: Record<BrandColorId, string>;
    fonts: FontPairId;
    corners: CornerId;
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

/** Starting kits, one per look in the New website dialog. */
export const BRAND_PRESETS = {
    modern: {
        colors: { brand: '#2563eb', brandForeground: '#ffffff', accent: '#f59e0b', surface: '#ffffff', ink: '#0f172a', muted: '#64748b' },
        fonts: 'modern',
        corners: 'soft',
    },
    minimal: {
        colors: { brand: '#18181b', brandForeground: '#ffffff', accent: '#a1a1aa', surface: '#fafafa', ink: '#18181b', muted: '#71717a' },
        fonts: 'minimal',
        corners: 'square',
    },
    premium: {
        colors: { brand: '#b08d57', brandForeground: '#111111', accent: '#e7dcc8', surface: '#111111', ink: '#f5f1ea', muted: '#a8a29e' },
        fonts: 'elegant',
        corners: 'square',
    },
    playful: {
        colors: { brand: '#ec4899', brandForeground: '#ffffff', accent: '#facc15', surface: '#fffbf5', ink: '#1e1b4b', muted: '#6b7280' },
        fonts: 'playful',
        corners: 'round',
    },
    bold: {
        colors: { brand: '#ef4444', brandForeground: '#ffffff', accent: '#111827', surface: '#ffffff', ink: '#111827', muted: '#4b5563' },
        fonts: 'bold',
        corners: 'soft',
    },
    warm: {
        colors: { brand: '#c2410c', brandForeground: '#ffffff', accent: '#65a30d', surface: '#fdf8f3', ink: '#3b2a1e', muted: '#7c6a5c' },
        fonts: 'friendly',
        corners: 'round',
    },
} satisfies Record<string, BrandKit>;

export type BrandPresetId = keyof typeof BRAND_PRESETS;
export const BRAND_PRESET_IDS = Object.keys(BRAND_PRESETS) as BrandPresetId[];

export function presetKit(id: BrandPresetId): BrandKit {
    const preset = BRAND_PRESETS[id];
    return { colors: { ...preset.colors }, fonts: preset.fonts, corners: preset.corners };
}

const BLOCK_START = '/* lathe:brand start */';
const BLOCK_END = '/* lathe:brand end */';
const FONTS_MARK = '/* lathe:brand-fonts */';

const fontStack = (font: FontFamily) => `"${font.family}", ${font.fallback}`;

function fontsImport(pair: FontPairId): string {
    const families = Array.from(new Set([FONT_PAIRS[pair].heading.family, FONT_PAIRS[pair].body.family]));
    const query = families.map((f) => `family=${f.replace(/ /g, '+')}:wght@400;700`).join('&');
    return `@import url("https://fonts.googleapis.com/css2?${query}&display=swap"); ${FONTS_MARK}`;
}

/** The CSS block that holds the kit. Edited by Lathe; the AI is told to keep it as is. */
export function buildBrandBlock(kit: BrandKit): string {
    const pair = FONT_PAIRS[kit.fonts];
    const colors = BRAND_COLOR_IDS.map((id) => `    --color-${BRAND_COLOR_TOKENS[id]}: ${kit.colors[id]};`);
    return [
        BLOCK_START,
        '@theme {',
        ...colors,
        `    --font-heading: ${fontStack(pair.heading)};`,
        `    --font-body: ${fontStack(pair.body)};`,
        `    --radius-brand: ${CORNER_RADIUS[kit.corners]};`,
        '}',
        'body {',
        '    background: var(--color-surface);',
        '    color: var(--color-ink);',
        '    font-family: var(--font-body);',
        '}',
        'h1, h2, h3, h4 {',
        '    font-family: var(--font-heading);',
        '}',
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
    return { colors, fonts, corners };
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
