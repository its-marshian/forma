import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * WCAG 2.1 AA contrast for the theme tokens in `@onlook/ui/globals.css`, in both themes:
 * text 4.5:1, focus ring and active borders 3:1. Disabled text is exempt (WCAG 1.4.3).
 */
const CSS = readFileSync(path.resolve(import.meta.dir, '../../../../../packages/ui/src/globals.css'), 'utf8');

function tokens(selector: string): Record<string, string> {
    const start = CSS.indexOf(selector);
    const block = CSS.slice(start, CSS.indexOf('\n}', start));
    return Object.fromEntries(
        [...block.matchAll(/--([a-z-]+):\s*([\d.]+ [\d.]+% [\d.]+%)/g)].map((m) => [m[1]!, m[2]!]),
    );
}

function luminance(hsl: string): number {
    const [h, s, l] = hsl.split(' ').map((v) => Number.parseFloat(v)) as [number, number, number];
    const sat = s / 100;
    const light = l / 100;
    const k = (n: number) => (n + h / 30) % 12;
    const a = sat * Math.min(light, 1 - light);
    const channel = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear(channel(0)) + 0.7152 * linear(channel(8)) + 0.0722 * linear(channel(4));
}

export function contrast(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
}

const ALL_SURFACES = [
    'background', 'background-onlook', 'background-primary', 'background-secondary', 'background-tertiary',
    'background-hover', 'background-active', 'card', 'popover', 'muted', 'accent', 'secondary', 'input',
];
const MAIN_SURFACES = ['background', 'background-primary', 'card', 'popover'];
/** Text colors and the surfaces they must be readable on. */
const TEXT: Record<string, string[]> = {
    'foreground-primary': ALL_SURFACES,
    'foreground-secondary': ALL_SURFACES,
    'foreground-tertiary': ALL_SURFACES,
    'muted-foreground': ALL_SURFACES,
    'foreground-brand': ALL_SURFACES,
    'foreground-positive': ALL_SURFACES,
    // Faintest text (hints, line numbers): only on the main surfaces.
    'foreground-quadranary': MAIN_SURFACES,
};
const PAIRS: [string, string][] = [
    ['primary-foreground', 'primary'],
    ['destructive-foreground', 'destructive'],
    ['foreground-positive', 'background-positive'],
];
const NON_TEXT: [string, string[]][] = [
    ['ring', ['background', 'background-secondary', 'background-tertiary', 'card', 'popover']],
    ['border-active', ['background']],
];

describe.each([
    ['light', ':root {'],
    ['dark', '.dark {'],
])('%s theme contrast', (_name, selector) => {
    const t = tokens(selector);

    it('keeps text at 4.5:1 or more', () => {
        const failures: string[] = [];
        for (const [fg, surfaces] of Object.entries(TEXT)) {
            for (const bg of surfaces) {
                const ratio = contrast(t[fg]!, t[bg]!);
                if (ratio < 4.5) failures.push(`${fg} on ${bg}: ${ratio.toFixed(2)}`);
            }
        }
        for (const [fg, bg] of PAIRS) {
            const ratio = contrast(t[fg]!, t[bg]!);
            if (ratio < 4.5) failures.push(`${fg} on ${bg}: ${ratio.toFixed(2)}`);
        }
        expect(failures).toEqual([]);
    });

    it('keeps focus rings and active borders at 3:1 or more', () => {
        const failures: string[] = [];
        for (const [fg, surfaces] of NON_TEXT) {
            for (const bg of surfaces) {
                const ratio = contrast(t[fg]!, t[bg]!);
                if (ratio < 3) failures.push(`${fg} on ${bg}: ${ratio.toFixed(2)}`);
            }
        }
        expect(failures).toEqual([]);
    });
});

describe('contrast()', () => {
    it('matches the WCAG formula', () => {
        expect(contrast('0 0% 0%', '0 0% 100%')).toBeCloseTo(21, 1);
        expect(contrast('0 0% 100%', '0 0% 100%')).toBeCloseTo(1, 5);
    });
});
