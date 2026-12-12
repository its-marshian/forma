import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { BASELINE_PATH, countByFile, isProse, scanApp } from './hardcoded';

/**
 * User-facing text belongs in `messages/*.json`. Files that still hard-code some are listed in
 * `hardcoded-baseline.json` with their count; the count may only go down. After moving strings
 * out, refresh it with `bun test/i18n/hardcoded.ts --baseline`.
 */
describe('hard-coded user-facing text', () => {
    it('adds none beyond the baseline', () => {
        const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as Record<string, number>;
        const current = countByFile(scanApp());
        const grown = Object.entries(current)
            .filter(([file, count]) => count > (baseline[file] ?? 0))
            .map(([file, count]) => `${file}: ${count} (baseline ${baseline[file] ?? 0})`);
        expect(grown).toEqual([]);
    }, 60000);

    it('tells prose from code-like tokens', () => {
        expect(isProse('Delete account')).toBe(true);
        expect(isProse('Cancel')).toBe(true);
        expect(isProse('px')).toBe(false);
        expect(isProse('PNG')).toBe(false);
        expect(isProse('⌘K')).toBe(false);
        expect(isProse('./app/page.tsx')).toBe(false);
        expect(isProse('42')).toBe(false);
    });
});
