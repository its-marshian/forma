/** Pure rules behind `checkDesign`, kept free of the DOM so they can be unit tested. */

export interface Rgba {
    r: number;
    g: number;
    b: number;
    a: number;
}

/** Parses the `rgb()` / `rgba()` strings `getComputedStyle` returns. Null for anything else. */
export function parseColor(value: string): Rgba | null {
    const match = value
        .trim()
        .match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
    if (!match) return null;
    const alphaRaw = match[4];
    const a = alphaRaw === undefined ? 1 : alphaRaw.endsWith('%') ? Number(alphaRaw.slice(0, -1)) / 100 : Number(alphaRaw);
    return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]), a };
}

/** `top` painted over an opaque `bottom`. */
export function blend(top: Rgba, bottom: Rgba): Rgba {
    const a = top.a;
    return {
        r: top.r * a + bottom.r * (1 - a),
        g: top.g * a + bottom.g * (1 - a),
        b: top.b * a + bottom.b * (1 - a),
        a: 1,
    };
}

function channel(value: number): number {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(color: Rgba): number {
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(foreground: Rgba, background: Rgba): number {
    const fg = relativeLuminance(foreground);
    const bg = relativeLuminance(background);
    const [light, dark] = fg > bg ? [fg, bg] : [bg, fg];
    return (light + 0.05) / (dark + 0.05);
}

/** WCAG "large text": 24 px, or 18.66 px (14 pt) when bold. */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
    return fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);
}

/** AA minimum for this text. */
export function requiredContrast(fontSizePx: number, fontWeight: number): number {
    return isLargeText(fontSizePx, fontWeight) ? 3 : 4.5;
}

const PLACEHOLDERS: RegExp[] = [
    /lorem ipsum/i,
    /dolor sit amet/i,
    /\[(?:your|insert|company|business|name|address|phone|email)[^\]]*\]/i,
    /\byour (?:company|business|brand) name\b/i,
    /\b(?:john|jane) doe\b/i,
    /\b555[-.\s]\d{4}\b/,
    /\b(?:email|info|hello)@example\.com\b/i,
    /\bTODO\b/,
    /\bcoming soon\.{3}\b/i,
];

/** The placeholder phrase in this text, if any (e.g. "lorem ipsum", "[Your company]"). */
export function findPlaceholder(text: string): string | null {
    for (const pattern of PLACEHOLDERS) {
        const match = text.match(pattern);
        if (match) return match[0];
    }
    return null;
}

/** More distinct text sizes than this on one page usually means no clear type scale. */
export const MAX_TYPE_SIZES = 8;
