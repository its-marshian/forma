import { describe, expect, it } from 'bun:test';
import { displayRadius, FULL_RADIUS, radiusPresetValue } from '../../src/utils/radius';

describe('radius display', () => {
    it('shows rounded-full as 9999, not the browser\'s huge number', () => {
        expect(displayRadius('3.35544e+07px')).toBe(FULL_RADIUS);
        expect(displayRadius('26843500px')).toBe(FULL_RADIUS);
        expect(displayRadius('9999px')).toBe(FULL_RADIUS);
    });

    it('keeps ordinary radii and handles missing values', () => {
        expect(displayRadius('8px')).toBe(8);
        expect(displayRadius('0px')).toBe(0);
        expect(displayRadius(undefined)).toBeUndefined();
        expect(displayRadius('')).toBeUndefined();
    });

    it('matches the Pill preset for any fully rounded value', () => {
        expect(radiusPresetValue('3.35544e+07px')).toBe('9999px');
        expect(radiusPresetValue('16px')).toBe('16px');
        expect(radiusPresetValue(undefined)).toBeUndefined();
    });
});
