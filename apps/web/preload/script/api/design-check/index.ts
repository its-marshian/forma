import { EditorAttributes } from '@onlook/constants';
import { blend, contrastRatio, findPlaceholder, MAX_TYPE_SIZES, parseColor, requiredContrast, type Rgba } from './rules';

/** Report at most this many of each kind, so a broken page doesn't flood the list. */
const MAX_PER_KIND = 6;
const MAX_TEXT_BLOCKS = 600;
/** Less visible text than this, and no images, means the page is effectively blank. */
const MIN_PAGE_TEXT = 20;

export type DesignIssueKind = 'lowContrast' | 'brokenImage' | 'placeholderText' | 'blankPage' | 'tooManyTypeSizes';

export interface DesignIssue {
    kind: DesignIssueKind;
    /** `data-oid`, so the AI can find the element in the code. */
    oid: string | null;
    tagName: string;
    /** A short piece of its text (or the image's src), to name it in plain words. */
    text: string;
    /** Plain-words detail: the ratio and colours, the placeholder found, the sizes used. */
    detail: string;
}

export interface DesignCheck {
    issues: DesignIssue[];
    /** Distinct font sizes used by visible text, smallest first (px). */
    typeSizes: number[];
    textBlocks: number;
    images: number;
}

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };

const isOurs = (el: Element): boolean => !!el.closest(`[${EditorAttributes.DATA_ONLOOK_IGNORE}="true"]`);

const isVisible = (el: Element, rect: DOMRect): boolean => {
    if (rect.width === 0 || rect.height === 0) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0;
};

const ownText = (el: Element): string =>
    Array.from(el.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

const issue = (kind: DesignIssueKind, el: Element, text: string, detail: string): DesignIssue => ({
    kind,
    oid: el.getAttribute(EditorAttributes.DATA_ONLOOK_ID),
    tagName: el.tagName.toLowerCase(),
    text: text.slice(0, 60),
    detail,
});

const hex = (color: Rgba): string =>
    `#${[color.r, color.g, color.b].map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;

/**
 * The colour behind an element: the first opaque background up the tree, blending translucent
 * ones on the way. Null when an image or gradient is in the way (its colour can't be known).
 */
function backgroundBehind(el: Element): Rgba | null {
    const layers: Rgba[] = [];
    for (let node: Element | null = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.backgroundImage && style.backgroundImage !== 'none') return null;
        const color = parseColor(style.backgroundColor);
        if (color && color.a > 0) {
            layers.push(color);
            if (color.a >= 1) break;
        }
    }
    return layers.reduceRight<Rgba>((under, layer) => blend(layer, under), WHITE);
}

/**
 * Design problems a screenshot alone can hide: text that fails WCAG AA contrast, images that did
 * not load, leftover filler copy, a blank page, and too many text sizes (no clear type scale).
 * The AI design review calls this alongside a screenshot of each screen.
 */
export function checkDesign(): DesignCheck {
    const contrast: { ratio: number; issue: DesignIssue }[] = [];
    const placeholders: DesignIssue[] = [];
    const sizes = new Set<number>();
    let textBlocks = 0;
    let visibleText = 0;

    for (const el of Array.from(document.body.querySelectorAll('*'))) {
        if (textBlocks >= MAX_TEXT_BLOCKS) break;
        if (isOurs(el) || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
        const text = ownText(el);
        if (!text) continue;
        const rect = el.getBoundingClientRect();
        if (!isVisible(el, rect)) continue;
        textBlocks++;
        visibleText += text.length;

        const style = getComputedStyle(el);
        const fontSize = parseFloat(style.fontSize);
        const fontWeight = Number(style.fontWeight) || 400;
        if (Number.isFinite(fontSize)) sizes.add(Math.round(fontSize));

        const placeholder = findPlaceholder(text);
        if (placeholder && placeholders.length < MAX_PER_KIND) {
            placeholders.push(issue('placeholderText', el, text, `Filler text "${placeholder}"`));
        }

        const color = parseColor(style.color);
        const background = backgroundBehind(el);
        if (!color || !background) continue;
        const foreground = color.a < 1 ? blend(color, background) : color;
        const ratio = contrastRatio(foreground, background);
        const needed = requiredContrast(fontSize, fontWeight);
        if (ratio < needed) {
            contrast.push({
                ratio,
                issue: issue(
                    'lowContrast',
                    el,
                    text,
                    `Contrast ${ratio.toFixed(2)}:1, needs ${needed}:1 (text ${hex(foreground)} on ${hex(background)})`,
                ),
            });
        }
    }

    const brokenImages: DesignIssue[] = [];
    const images = Array.from(document.images).filter((img) => !isOurs(img));
    for (const img of images) {
        if (brokenImages.length >= MAX_PER_KIND) break;
        const broken = !img.getAttribute('src') || (img.complete && img.naturalWidth === 0);
        if (broken) {
            brokenImages.push(issue('brokenImage', img, img.getAttribute('src') ?? img.alt ?? '', 'Image did not load'));
        }
    }

    const typeSizes = [...sizes].sort((a, b) => a - b);
    const issues: DesignIssue[] = [
        ...contrast.sort((a, b) => a.ratio - b.ratio).slice(0, MAX_PER_KIND).map((entry) => entry.issue),
        ...brokenImages,
        ...placeholders,
    ];
    if (visibleText < MIN_PAGE_TEXT && images.length === 0) {
        issues.push(issue('blankPage', document.body, '', 'The page shows almost nothing'));
    }
    if (typeSizes.length > MAX_TYPE_SIZES) {
        issues.push(
            issue('tooManyTypeSizes', document.body, '', `${typeSizes.length} text sizes: ${typeSizes.join(', ')} px`),
        );
    }
    return { issues, typeSizes, textBlocks, images: images.length };
}
