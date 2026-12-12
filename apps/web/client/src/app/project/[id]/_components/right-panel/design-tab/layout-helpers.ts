export type Edge = 'start' | 'center' | 'end';

/** Rotation in degrees from a computed `transform` (`none`, `matrix(a, b, …)` or `matrix3d(…)`). */
export function rotationFromTransform(transform: string | undefined): number {
    if (!transform || transform === 'none') return 0;
    const values = /matrix(3d)?\(([^)]+)\)/.exec(transform)?.[2]?.split(',').map((v) => parseFloat(v));
    if (!values || values.length < 2) return 0;
    const [a, b] = values as [number, number];
    const deg = Math.round((Math.atan2(b, a) * 180) / Math.PI * 100) / 100;
    return deg === 0 ? 0 : deg; // no -0
}

const toEdge = (value: string | undefined): Edge | undefined => {
    switch (value) {
        case 'start':
        case 'flex-start':
        case 'left':
        case 'top':
        case 'normal':
        case 'stretch':
            return 'start';
        case 'center':
            return 'center';
        case 'end':
        case 'flex-end':
        case 'right':
        case 'bottom':
            return 'end';
        default:
            return undefined; // space-between etc.: no single cell
    }
};

const isColumn = (direction: string | undefined) => direction?.startsWith('column') ?? false;

/**
 * Which cell of the 3×3 alignment grid a flex container's children sit in. In a row, justify-content
 * is horizontal and align-items vertical; in a column they swap.
 */
export function alignmentCell(
    direction: string | undefined,
    justifyContent: string | undefined,
    alignItems: string | undefined,
): { h: Edge; v: Edge } | undefined {
    const main = toEdge(justifyContent);
    const cross = toEdge(alignItems);
    if (!main || !cross) return undefined;
    return isColumn(direction) ? { h: cross, v: main } : { h: main, v: cross };
}

const CSS_VALUE: Record<Edge, string> = { start: 'flex-start', center: 'center', end: 'flex-end' };

/** The justify-content / align-items that put a flex container's children in cell (h, v). */
export function alignmentStyles(direction: string | undefined, h: Edge, v: Edge) {
    const [main, cross] = isColumn(direction) ? [v, h] : [h, v];
    return { justifyContent: CSS_VALUE[main], alignItems: CSS_VALUE[cross] };
}

export const isFlex = (display: string | undefined) => display === 'flex' || display === 'inline-flex';
