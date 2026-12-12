import type { DomElement } from '@onlook/models';
import { getHtmlElement } from '../../../helpers';
import { getOrAssignDomId } from '../../../helpers/ids';
import { getDomElement } from '../helpers';

/**
 * Free placement (Design workspace, Alt-drag): take an element out of the layout and position it
 * with left/top relative to its parent, like a Figma frame. The editor writes the final
 * position/left/top/width to code; these functions only drive the live DOM.
 */
const START_ATTR = 'data-lathe-free-start';

export interface FreeMoveStart {
    left: number;
    top: number;
    width: number;
    /** The element was already absolutely positioned, so only left/top change. */
    wasAbsolute: boolean;
    /** The parent was `position: static` and was made `relative` to hold the element. */
    parentMadeRelative: boolean;
    parent: DomElement | null;
}

export function startFreeMove(domId: string): FreeMoveStart | null {
    const el = getHtmlElement(domId);
    if (!el) return null;
    const styles = window.getComputedStyle(el);
    const wasAbsolute = styles.position === 'absolute';

    if (wasAbsolute) {
        const start = { left: el.offsetLeft, top: el.offsetTop };
        el.setAttribute(START_ATTR, JSON.stringify(start));
        return { ...start, width: el.getBoundingClientRect().width, wasAbsolute, parentMadeRelative: false, parent: null };
    }

    const parent = el.parentElement;
    if (!parent) return null;
    const parentMadeRelative = window.getComputedStyle(parent).position === 'static';
    if (parentMadeRelative) {
        parent.style.position = 'relative';
    }
    getOrAssignDomId(parent);

    const rect = el.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    // `left`/`top` place the margin box, so take the margins off to keep the element where it is.
    const left =
        rect.left - parentRect.left - parent.clientLeft + parent.scrollLeft - (parseFloat(styles.marginLeft) || 0);
    const top =
        rect.top - parentRect.top - parent.clientTop + parent.scrollTop - (parseFloat(styles.marginTop) || 0);
    const width = rect.width;

    el.style.position = 'absolute';
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
    el.style.width = `${Math.round(width)}px`;
    el.setAttribute(START_ATTR, JSON.stringify({ left, top }));

    return { left, top, width, wasAbsolute, parentMadeRelative, parent: getDomElement(parent, true) };
}

export function freeMove(domId: string, dx: number, dy: number): void {
    const el = getHtmlElement(domId);
    if (!el) return;
    const start = JSON.parse(el.getAttribute(START_ATTR) || 'null') as { left: number; top: number } | null;
    if (!start) return;
    el.style.left = `${Math.round(start.left + dx)}px`;
    el.style.top = `${Math.round(start.top + dy)}px`;
}

export function endFreeMove(domId: string): { left: string; top: string } | null {
    const el = getHtmlElement(domId);
    if (!el) return null;
    el.removeAttribute(START_ATTR);
    return { left: el.style.left, top: el.style.top };
}

/**
 * Drop the inline styles the free move used, once the editor has applied the result as a style
 * change (inline styles would otherwise override it, and any later edit or undo).
 */
export function clearFreeMove(domId: string, parentDomId: string | null): void {
    const el = getHtmlElement(domId);
    if (el) {
        el.removeAttribute(START_ATTR);
        for (const prop of ['position', 'left', 'top', 'width']) el.style.removeProperty(prop);
    }
    if (parentDomId) {
        getHtmlElement(parentDomId)?.style.removeProperty('position');
    }
}
