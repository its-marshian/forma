import { describe, expect, it } from 'bun:test';
import {
    applyBrandKit,
    BRAND_PRESET_IDS,
    buildBrandBlock,
    contrastProblems,
    FONT_PAIR_IDS,
    fluidSize,
    hexContrast,
    parseBrandKit,
    presetKit,
    removeBrandKit,
    TYPE_STEPS,
    typeScale,
} from './index';

const STARTER_CSS = `@import "tailwindcss";

:root {
  --background: #ffffff;
}

body {
  font-family: Arial, Helvetica, sans-serif;
}
`;

describe('brand kit', () => {
    it('round-trips through a stylesheet', () => {
        const kit = presetKit('premium');
        const css = applyBrandKit(STARTER_CSS, kit);
        expect(parseBrandKit(css)).toEqual(kit);
        expect(css.split('\n')[0]).toContain('fonts.googleapis.com');
        expect(css).toContain('family=Playfair+Display:wght@400;700&family=Lato:wght@400;700');
    });

    it('replaces an earlier kit instead of adding a second one', () => {
        const once = applyBrandKit(STARTER_CSS, presetKit('modern'));
        const twice = applyBrandKit(once, presetKit('warm'));
        expect(twice.match(/lathe:brand start/g)).toHaveLength(1);
        expect(twice.match(/lathe:brand-fonts/g)).toHaveLength(1);
        expect(parseBrandKit(twice)).toEqual(presetKit('warm'));
    });

    it('leaves the rest of the stylesheet untouched', () => {
        const css = applyBrandKit(STARTER_CSS, presetKit('bold'));
        expect(removeBrandKit(css).trim()).toBe(STARTER_CSS.trim());
    });

    it('returns null for a site without a kit', () => {
        expect(parseBrandKit(STARTER_CSS)).toBeNull();
    });
});

describe('design tokens', () => {
    it('keeps every preset readable (WCAG AA)', () => {
        for (const id of BRAND_PRESET_IDS) {
            expect({ id, problems: contrastProblems(presetKit(id)) }).toEqual({ id, problems: [] });
        }
    });

    it('flags hard-to-read colour pairs', () => {
        const kit = presetKit('modern');
        kit.colors.muted = '#cbd5e1';
        expect(contrastProblems(kit).map((problem) => problem.text)).toEqual(['muted']);
    });

    it('measures contrast like WCAG', () => {
        expect(hexContrast('#000', '#ffffff')).toBeCloseTo(21, 0);
        expect(hexContrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
        expect(hexContrast('rgb(0,0,0)', '#fff')).toBeNull();
    });

    it('grows the type scale step by step on phones and laptops', () => {
        const bounds = (size: string) => {
            const numbers = [...size.matchAll(/([\d.]+)rem/g)].map((match) => Number(match[1]));
            return { min: numbers[0]!, max: numbers[numbers.length - 1]! };
        };
        for (const pair of FONT_PAIR_IDS) {
            const scale = typeScale(pair);
            for (let i = 1; i < TYPE_STEPS.length; i++) {
                const smaller = bounds(scale[TYPE_STEPS[i - 1]!].size);
                const larger = bounds(scale[TYPE_STEPS[i]!].size);
                expect(larger.min).toBeGreaterThanOrEqual(smaller.min);
                expect(larger.max).toBeGreaterThan(smaller.max);
            }
            expect(scale.body.size).toBe('1rem');
            expect(bounds(scale.display.size).min).toBeLessThan(3);
        }
    });

    it('builds a clamp that hits its ends at phone and laptop widths', () => {
        const css = fluidSize(2, 4);
        const [, intercept, slope] = css.match(/clamp\(2rem, ([\d.-]+)rem \+ ([\d.]+)vw, 4rem\)/)!.map(Number);
        const at = (widthRem: number) => intercept! + (slope! / 100) * widthRem;
        expect(at(24)).toBeCloseTo(2, 2);
        expect(at(80)).toBeCloseTo(4, 2);
    });

    it('writes the type, spacing and width tokens into the kit', () => {
        const block = buildBrandBlock(presetKit('bold'));
        for (const step of TYPE_STEPS) {
            expect(block).toContain(`--text-${step}:`);
            expect(block).toContain(`--text-${step}--line-height:`);
        }
        expect(block).toContain('--spacing-section: clamp(');
        expect(block).toContain('--container-site: 72rem;');
    });
});

describe('line heights', () => {
    it('are written with at most two decimals', () => {
        for (const pair of FONT_PAIR_IDS) {
            for (const { leading } of Object.values(typeScale(pair))) {
                expect(String(leading)).toMatch(/^\d+(\.\d{1,2})?$/);
            }
        }
    });
});

describe('brand kit styles', () => {
    it('writes the style tokens and reads the style back', async () => {
        const { STYLE_IDS } = await import('./index');
        for (const style of STYLE_IDS) {
            const kit = { ...presetKit('modern'), style };
            const css = applyBrandKit(STARTER_CSS, kit);
            expect(parseBrandKit(css)?.style).toBe(style);
            for (const token of ['--radius-button:', '--border-brand:', '--shadow-brand:', '--shadow-brand-lg:', '--default-transition-duration:']) {
                expect(css).toContain(token);
            }
        }
    });

    it('makes the same colours feel different', () => {
        const base = presetKit('modern');
        const bold = buildBrandBlock({ ...base, style: 'bold' });
        const editorial = buildBrandBlock({ ...base, style: 'editorial' });
        expect(bold).toContain('--border-brand: 2px;');
        expect(bold).toContain('--shadow-brand: 4px 4px 0 0 var(--color-ink);');
        expect(bold).toContain('--radius-button: 0px;');
        expect(editorial).toContain('--shadow-brand: 0 0 #0000;');
        expect(buildBrandBlock({ ...base, style: 'soft' })).toContain('--radius-button: 9999px;');
        // The clean style's button follows the site corners.
        expect(buildBrandBlock({ ...base, corners: 'round', style: 'clean' })).toContain('--radius-button: 16px;');
    });

    it('reads a kit written before styles existed as clean', () => {
        const old = applyBrandKit(STARTER_CSS, presetKit('modern')).replace(/\/\* style: [a-z]+ \*\/\n/, '');
        expect(old).not.toContain('style:');
        expect(parseBrandKit(old)?.style).toBe('clean');
    });
});

