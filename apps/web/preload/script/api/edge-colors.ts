/**
 * The colours at the top and bottom edges of the page, so a phone frame's status bar and home
 * indicator can match the app (on a phone they sit over the app's own header and background).
 */

let canvasContext: CanvasRenderingContext2D | null | undefined;

/** Any CSS colour (rgb, hex, oklch…) as RGBA, read back through a 1×1 canvas. */
function toRgba(color: string): [number, number, number, number] | null {
    if (canvasContext === undefined) {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        canvasContext = canvas.getContext('2d', { willReadFrequently: true });
    }
    if (!canvasContext) return null;
    canvasContext.clearRect(0, 0, 1, 1);
    canvasContext.fillStyle = 'rgba(0, 0, 0, 0)';
    canvasContext.fillStyle = color;
    canvasContext.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = canvasContext.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a];
}

/** `rgb(r, g, b)` of the first non-transparent background at the centre of the given row. */
function colorAt(y: number): string {
    const white = 'rgb(255, 255, 255)';
    const start = document.elementFromPoint(window.innerWidth / 2, y);
    const chain: Element[] = [];
    for (let el: Element | null = start; el; el = el.parentElement) chain.push(el);
    if (!chain.includes(document.documentElement)) chain.push(document.documentElement);

    for (const el of chain) {
        const rgba = toRgba(window.getComputedStyle(el).backgroundColor);
        if (rgba && rgba[3] > 128) return `rgb(${rgba[0]}, ${rgba[1]}, ${rgba[2]})`;
    }
    return white;
}

export function getEdgeColors(): { top: string; bottom: string } {
    return { top: colorAt(1), bottom: colorAt(Math.max(1, window.innerHeight - 2)) };
}
