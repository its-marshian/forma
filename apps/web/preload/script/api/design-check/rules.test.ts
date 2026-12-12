import { describe, expect, it } from 'bun:test';
import { blend, contrastRatio, findPlaceholder, parseColor, requiredContrast } from './rules';

describe('parseColor', () => {
    it('reads computed rgb and rgba values', () => {
        expect(parseColor('rgb(255, 0, 10)')).toEqual({ r: 255, g: 0, b: 10, a: 1 });
        expect(parseColor('rgba(0, 0, 0, 0.5)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
        expect(parseColor('rgb(0 0 0 / 25%)')).toEqual({ r: 0, g: 0, b: 0, a: 0.25 });
        expect(parseColor('transparent')).toBeNull();
        expect(parseColor('oklch(0.5 0.1 200)')).toBeNull();
    });
});

describe('contrastRatio', () => {
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const white = { r: 255, g: 255, b: 255, a: 1 };

    it('matches the WCAG extremes', () => {
        expect(contrastRatio(black, white)).toBeCloseTo(21, 0);
        expect(contrastRatio(white, white)).toBeCloseTo(1, 5);
    });

    it('fails light grey on white and passes dark grey', () => {
        expect(contrastRatio({ r: 170, g: 170, b: 170, a: 1 }, white)).toBeLessThan(4.5);
        expect(contrastRatio({ r: 85, g: 85, b: 85, a: 1 }, white)).toBeGreaterThan(4.5);
    });

    it('accounts for translucent text', () => {
        const faded = blend({ r: 0, g: 0, b: 0, a: 0.3 }, white);
        expect(contrastRatio(faded, white)).toBeLessThan(3);
    });
});

describe('requiredContrast', () => {
    it('relaxes the minimum for large or bold text', () => {
        expect(requiredContrast(16, 400)).toBe(4.5);
        expect(requiredContrast(24, 400)).toBe(3);
        expect(requiredContrast(19, 700)).toBe(3);
    });
});

describe('findPlaceholder', () => {
    it('spots filler copy', () => {
        expect(findPlaceholder('Lorem ipsum dolor sit amet')).toBe('Lorem ipsum');
        expect(findPlaceholder('Call [Your phone number] today')).toBe('[Your phone number]');
        expect(findPlaceholder('Write to hello@example.com')).toBe('hello@example.com');
        expect(findPlaceholder('Call 555-0199')).toBe('555-0199');
    });

    it('leaves real copy alone', () => {
        expect(findPlaceholder('Fresh pasta made every morning in Leeds')).toBeNull();
        expect(findPlaceholder('Call 0113 496 0000')).toBeNull();
    });
});
