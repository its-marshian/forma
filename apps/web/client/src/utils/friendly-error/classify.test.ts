import { describe, expect, it } from 'bun:test';
import { classifyError } from './classify';

describe('classifyError', () => {
    it('recognises a site that is still starting', () => {
        expect(classifyError(new Error('File system not initialized'))).toBe('starting');
        expect(classifyError(new Error('Provider not initialized'))).toBe('starting');
    });

    it('recognises network, time, sign-in and limit problems', () => {
        expect(classifyError(new TypeError('Failed to fetch'))).toBe('offline');
        expect(classifyError(new Error('Request timed out after 30000ms'))).toBe('timeout');
        expect(classifyError(new Error('UNAUTHORIZED'))).toBe('signedOut');
        expect(classifyError('429 Too Many Requests')).toBe('limit');
    });

    it('falls back to a general message', () => {
        expect(classifyError(new Error('Cannot read properties of undefined'))).toBe('generic');
        expect(classifyError({ weird: true })).toBe('generic');
        expect(classifyError(undefined)).toBe('generic');
    });
});
