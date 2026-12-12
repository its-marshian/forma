import { EditorAttributes } from '@onlook/constants';

/** Smallest comfortable tap target (WCAG 2.2 target size, level AA). */
const MIN_TAP_SIZE = 24;
/** Ignore sub-pixel rounding. */
const TOLERANCE = 1;
/** Report at most this many of each kind, so a broken page doesn't flood the list. */
const MAX_PER_KIND = 5;
/** Two text blocks overlap when they share at least this much of the smaller one's area. */
const OVERLAP_SHARE = 0.3;
const MAX_TEXT_BLOCKS = 400;

export type MobileIssueKind = 'overflow' | 'overlap' | 'tapTarget';

export interface MobileIssue {
    kind: MobileIssueKind;
    /** `data-odid` of the element, to select it on the canvas. */
    domId: string | null;
    /** `data-oid`, so the AI can find it in the code. */
    oid: string | null;
    tagName: string;
    /** A short piece of its text, to name it in plain words. */
    text: string;
    /** For overlaps: the text it runs into. */
    otherText?: string;
    width: number;
    height: number;
}

const isVisible = (el: Element, rect: DOMRect): boolean => {
    if (rect.width === 0 || rect.height === 0) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0;
};

const isOurs = (el: Element): boolean => !!el.closest(`[${EditorAttributes.DATA_ONLOOK_IGNORE}="true"]`);

const shortText = (el: Element): string =>
    (el.textContent ?? el.getAttribute('aria-label') ?? el.getAttribute('alt') ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 60);

const toIssue = (kind: MobileIssueKind, el: Element, rect: DOMRect, extra: Partial<MobileIssue> = {}): MobileIssue => ({
    kind,
    domId: el.getAttribute(EditorAttributes.DATA_ONLOOK_DOM_ID),
    oid: el.getAttribute(EditorAttributes.DATA_ONLOOK_ID),
    tagName: el.tagName.toLowerCase(),
    text: shortText(el),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    ...extra,
});

/** True when an ancestor clips or scrolls sideways, so sticking out is intended (carousels, marquees). */
const isClippedSideways = (el: Element): boolean => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
        const overflowX = getComputedStyle(node).overflowX;
        if (overflowX === 'hidden' || overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'clip') {
            return true;
        }
    }
    return false;
};

function findOverflow(viewportWidth: number): MobileIssue[] {
    const issues: MobileIssue[] = [];
    const all = Array.from(document.body.querySelectorAll('*'));
    for (const el of all) {
        if (issues.length >= MAX_PER_KIND) break;
        if (isOurs(el)) continue;
        const rect = el.getBoundingClientRect();
        const sticksOut = rect.right > viewportWidth + TOLERANCE || rect.left < -TOLERANCE;
        // Cheap geometry first; computed styles only for the few that stick out.
        if (!sticksOut || !isVisible(el, rect) || isClippedSideways(el)) continue;
        // Report the outermost element that sticks out, not each of its children.
        if (issues.some((issue) => issue.domId && el.closest(`[${EditorAttributes.DATA_ONLOOK_DOM_ID}="${issue.domId}"]`))) {
            continue;
        }
        issues.push(toIssue('overflow', el, rect));
    }
    return issues;
}

function findSmallTapTargets(): MobileIssue[] {
    const issues: MobileIssue[] = [];
    const targets = document.body.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"]');
    for (const el of Array.from(targets)) {
        if (issues.length >= MAX_PER_KIND) break;
        if (isOurs(el)) continue;
        const rect = el.getBoundingClientRect();
        if (!isVisible(el, rect)) continue;
        if (rect.width >= MIN_TAP_SIZE - TOLERANCE && rect.height >= MIN_TAP_SIZE - TOLERANCE) continue;
        // Links inside a sentence are exempt: their size is set by the text around them.
        const parent = el.parentElement;
        const inSentence =
            el.tagName === 'A' &&
            !!parent &&
            Array.from(parent.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
        if (inSentence) continue;
        issues.push(toIssue('tapTarget', el, rect));
    }
    return issues;
}

function findOverlappingText(): MobileIssue[] {
    const blocks: { el: Element; rect: DOMRect }[] = [];
    for (const el of Array.from(document.body.querySelectorAll('*'))) {
        if (blocks.length >= MAX_TEXT_BLOCKS) break;
        if (isOurs(el)) continue;
        const hasOwnText = Array.from(el.childNodes).some(
            (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
        );
        if (!hasOwnText) continue;
        const rect = el.getBoundingClientRect();
        if (isVisible(el, rect)) blocks.push({ el, rect });
    }

    const issues: MobileIssue[] = [];
    for (let i = 0; i < blocks.length && issues.length < MAX_PER_KIND; i++) {
        const a = blocks[i]!;
        for (let j = i + 1; j < blocks.length; j++) {
            const b = blocks[j]!;
            if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
            const width = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
            const height = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
            if (width <= 0 || height <= 0) continue;
            const smaller = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
            if ((width * height) / smaller < OVERLAP_SHARE) continue;
            issues.push(toIssue('overlap', a.el, a.rect, { otherText: shortText(b.el) }));
            break;
        }
    }
    return issues;
}

/**
 * Looks for what usually breaks on a phone (plan 2B item 7): content wider than the screen, text
 * running into other text, and buttons or links too small to tap.
 */
export function checkMobileLayout(): MobileIssue[] {
    if (!document.body) return [];
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    return [...findOverflow(viewportWidth), ...findOverlappingText(), ...findSmallTapTargets()];
}
