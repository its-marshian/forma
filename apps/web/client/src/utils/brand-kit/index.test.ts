import { describe, expect, it } from 'bun:test';
import { applyBrandKit, parseBrandKit, presetKit, removeBrandKit } from './index';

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
