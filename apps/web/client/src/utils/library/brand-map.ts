import type { SectionNode } from './types';

/**
 * Library pieces come in plain Tailwind colours (gray, indigo…). When the site has a brand kit
 * (`--color-brand`, `ink`, `surface`, `muted`, `--radius-brand`, `--font-heading`), swap them for
 * the kit's tokens so the piece matches the site and follows later brand changes. Greys become
 * ink/surface tints, the accent colour becomes the brand colour, and red, green, amber, yellow,
 * orange and emerald stay as they are: they mean error, success and warning.
 */
const NEUTRAL = new Set(['gray', 'slate', 'zinc', 'neutral', 'stone']);
const ACCENT = new Set(['indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose', 'blue', 'sky', 'cyan', 'teal']);
const COLOR_UTILITIES = 'bg|text|border|ring|outline|fill|stroke|from|via|to|divide|placeholder|accent|caret|decoration';

const COLOR_CLASS = new RegExp(`^(${COLOR_UTILITIES})-([a-z]+)-(\\d{2,3})(?:/(\\d+))?$`);
const PLAIN_COLOR_CLASS = new RegExp(`^(${COLOR_UTILITIES})-(white|black)(?:/(\\d+))?$`);
const ROUNDED_CLASS = /^rounded(?:-(t|b|l|r|tl|tr|bl|br|s|e|ss|se|es|ee))?-(lg|xl|2xl|3xl)$/;

/** Splits `hover:sm:bg-gray-100` into its variants (`hover:sm:`) and the class (`bg-gray-100`). */
function splitVariants(className: string): [string, string] {
    let depth = 0;
    let cut = -1;
    for (let i = 0; i < className.length; i++) {
        const char = className[i];
        if (char === '[') depth++;
        else if (char === ']') depth--;
        else if (char === ':' && depth === 0) cut = i;
    }
    return [className.slice(0, cut + 1), className.slice(cut + 1)];
}

const tint = (utility: string, token: string, percent: number) =>
    percent >= 100 ? `${utility}-${token}` : `${utility}-${token}/${percent}`;

function neutral(utility: string, shade: number, onBrand: boolean): string {
    if (utility === 'bg') {
        if (shade <= 100) return tint('bg', 'ink', 5);
        if (shade <= 200) return tint('bg', 'ink', 10);
        if (shade <= 400) return tint('bg', 'ink', 20);
        if (shade <= 600) return tint('bg', 'ink', 60);
        return shade >= 800 ? 'bg-brand' : 'bg-brand/90';
    }
    if (utility === 'text' || utility === 'placeholder' || utility === 'caret' || utility === 'decoration' || utility === 'accent') {
        const prefix = utility;
        if (shade >= 800) return `${prefix}-ink`;
        if (shade >= 600) return tint(prefix, 'ink', 80);
        if (shade >= 400) return `${prefix}-muted`;
        return onBrand ? tint(prefix, 'brand-foreground', 80) : `${prefix}-muted`;
    }
    if (utility === 'fill' || utility === 'stroke') return shade >= 600 ? `${utility}-ink` : `${utility}-muted`;
    if (utility === 'from' || utility === 'via' || utility === 'to') return tint(utility, 'ink', shade <= 200 ? 5 : shade <= 400 ? 20 : 80);
    // border, ring, outline, divide
    if (shade <= 200) return tint(utility, 'ink', 10);
    if (shade <= 400) return tint(utility, 'ink', 20);
    return tint(utility, 'ink', shade >= 700 ? 80 : 40);
}

function accent(utility: string, shade: number): string {
    if (utility === 'bg' || utility === 'from' || utility === 'via' || utility === 'to') {
        if (shade <= 100) return tint(utility, 'brand', 10);
        if (shade <= 300) return tint(utility, 'brand', 20);
        return shade >= 700 ? tint(utility, 'brand', 90) : `${utility}-brand`;
    }
    if (shade <= 300 && utility === 'text') return tint('text', 'brand', 60);
    if (shade <= 200) return tint(utility, 'brand', 20);
    return `${utility}-brand`;
}

const SHADOW_CLASS = /^shadow(?:-(xs|sm|md|lg|xl|2xl))?$/;
const BORDER_WIDTH_CLASS = /^border(?:-(t|b|l|r|x|y|s|e))?$/;
const BUTTON_ROUNDED_CLASS = /^rounded(?:-(sm|md|lg|xl|2xl|3xl|full))?$/;

/**
 * The style tokens (`shadow-brand`, `border-(length:--border-brand)`) exist only in kits written
 * since styles were added; with an older kit these stay as plain Tailwind so nothing disappears.
 */
function styleClass(base: string): string | null {
    const shadow = SHADOW_CLASS.exec(base);
    if (shadow) return shadow[1] === 'md' || shadow[1] === 'lg' || shadow[1] === 'xl' || shadow[1] === '2xl' ? 'shadow-brand-lg' : 'shadow-brand';
    const border = BORDER_WIDTH_CLASS.exec(base);
    if (border) return `border${border[1] ? `-${border[1]}` : ''}-(length:--border-brand)`;
    return null;
}

/** The brand-token form of one class, or the class itself when it isn't a colour or corner to swap. */
export function brandClass(className: string, onBrand = false, styled = false): string {
    const [variants, base] = splitVariants(className);
    if (styled) {
        const mapped = styleClass(base);
        if (mapped) return `${variants}${mapped}`;
    }
    const rounded = ROUNDED_CLASS.exec(base);
    if (rounded) return `${variants}rounded${rounded[1] ? `-${rounded[1]}` : ''}-brand`;

    const plain = PLAIN_COLOR_CLASS.exec(base);
    if (plain) {
        const [, utility, color, alpha] = plain;
        const suffix = alpha ? `/${alpha}` : '';
        if (color === 'white') {
            if (utility === 'text') return `${variants}text-brand-foreground${suffix}`;
            if (utility === 'bg') return `${variants}bg-surface${suffix}`;
            return `${variants}${utility}-surface${suffix}`;
        }
        return `${variants}${utility}-ink${suffix}`;
    }

    const match = COLOR_CLASS.exec(base);
    if (!match) return className;
    const [, utility, color, shadeText, alpha] = match;
    const shade = Number(shadeText);
    let mapped: string | null = null;
    if (NEUTRAL.has(color!)) mapped = neutral(utility!, shade, onBrand);
    else if (ACCENT.has(color!)) mapped = accent(utility!, shade);
    if (mapped === null) return className;
    // Keep an explicit opacity (bg-gray-900/50) unless the swap already set one.
    if (alpha && !mapped.includes('/')) mapped = `${mapped}/${alpha}`;
    return `${variants}${mapped}`;
}

const HEADING = /^h[1-6]$/;
/** A photo behind the content, usually darkened by the colours on top of it. */
const PHOTO = /^bg-(\[url\(|blend-)/;
const NEUTRAL_OR_PLAIN = new RegExp(`^(bg|text|from|via|to)-(white|black|(${[...NEUTRAL].join('|')})-\\d+)(/\\d+)?$`);

/** A link or button that looks like a button: filled or outlined, with side padding. */
function isButtonLike(node: SectionNode, classes: string[]): boolean {
    if (node.tag !== 'a' && node.tag !== 'button') return false;
    const bases = classes.map((c) => splitVariants(c)[1]);
    return bases.some((c) => /^px-/.test(c)) && bases.some((c) => /^(bg|border|ring)(-|$)/.test(c)) && bases.some((c) => BUTTON_ROUNDED_CLASS.test(c));
}

/**
 * The piece with the site's brand tokens in place of plain Tailwind colours, corners and heading
 * font. With `styled` (the kit has a style) it also takes the site's shadows, border width and
 * button shape.
 */
export function brandify(node: SectionNode, onBrand = false, styled = false, onPhoto = false): SectionNode {
    let classes = node.className?.split(/\s+/).filter(Boolean) ?? [];
    if (styled && isButtonLike(node, classes)) {
        classes = classes.map((c) => {
            const [variants, base] = splitVariants(c);
            return BUTTON_ROUNDED_CLASS.test(base) ? `${variants}rounded-button` : c;
        });
    }
    // A solid dark or accent background makes its text and nested white the "on brand" pair.
    const isOnBrand =
        onBrand || classes.some((c) => /^bg-(gray|slate|zinc|neutral|stone)-(800|900|950)$/.test(c) || ACCENT_SOLID.test(c));
    // Over a photo, the darkening and the white text are about legibility, not the site's palette.
    const isOnPhoto = onPhoto || classes.some((c) => PHOTO.test(splitVariants(c)[1]));
    const mapped = classes.map((c) => (isOnPhoto && NEUTRAL_OR_PLAIN.test(splitVariants(c)[1]) ? c : brandClass(c, onBrand, styled)));
    if (HEADING.test(node.tag) && !classes.some((c) => /^font-(sans|serif|mono|heading|body)$/.test(c))) {
        mapped.push('font-heading');
    }
    return {
        ...node,
        className: mapped.length ? mapped.join(' ') : node.className,
        children: node.children?.map((child) => brandify(child, isOnBrand, styled, isOnPhoto)),
    };
}

const ACCENT_SOLID = new RegExp(`^bg-(${[...ACCENT].join('|')})-(500|600|700|800|900)$`);
