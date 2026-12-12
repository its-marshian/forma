import { describe, expect, it } from 'bun:test';
import { cn } from '../src/utils/cn';

describe('cn', () => {
    it('keeps a custom text size next to a text colour', () => {
        expect(cn('text-mini font-medium', 'text-foreground-primary')).toBe('text-mini font-medium text-foreground-primary');
        expect(cn('text-small-plus', 'text-foreground-tertiary')).toBe('text-small-plus text-foreground-tertiary');
    });

    it('lets a later text size win over an earlier one', () => {
        expect(cn('text-mini', 'text-small')).toBe('text-small');
        expect(cn('text-sm', 'text-mini')).toBe('text-mini');
    });
});
