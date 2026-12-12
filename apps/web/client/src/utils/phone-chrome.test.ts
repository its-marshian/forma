import { describe, expect, it } from 'bun:test';
import { appViewportHeight, isDarkColor, phoneChromeFor } from './phone-chrome';

describe('phone chrome', () => {
    it('only applies to phone-sized screens of mobile apps', () => {
        expect(phoneChromeFor({ width: 390, height: 844 }, false)).toBeNull();
        expect(phoneChromeFor({ width: 1440, height: 900 }, true)).toBeNull();
        expect(phoneChromeFor({ width: 834, height: 1112 }, true)).toBeNull();
        expect(phoneChromeFor({ width: 844, height: 390 }, true)).toBeNull();
    });

    it('matches iPhone safe areas', () => {
        expect(phoneChromeFor({ width: 402, height: 874 }, true)).toMatchObject({ statusBar: 59, homeIndicator: 34, island: true });
        expect(phoneChromeFor({ width: 390, height: 844 }, true)).toMatchObject({ statusBar: 47, homeIndicator: 34, island: false });
        expect(phoneChromeFor({ width: 375, height: 667 }, true)).toMatchObject({ statusBar: 20, homeIndicator: 0 });
    });

    it('gives the app what is left', () => {
        expect(appViewportHeight(844, phoneChromeFor({ width: 390, height: 844 }, true))).toBe(763);
        expect(appViewportHeight(844, null)).toBe(844);
    });
});

describe('status bar contrast', () => {
    it('turns the icons white on dark apps', () => {
        expect(isDarkColor('rgb(0, 0, 0)')).toBe(true);
        expect(isDarkColor('rgb(24, 24, 27)')).toBe(true);
        expect(isDarkColor('rgb(37, 99, 235)')).toBe(true);
        expect(isDarkColor('rgb(255, 255, 255)')).toBe(false);
        expect(isDarkColor('rgb(250, 250, 250)')).toBe(false);
        expect(isDarkColor('rgb(250, 204, 21)')).toBe(false);
        expect(isDarkColor('not a colour')).toBe(false);
    });
});
