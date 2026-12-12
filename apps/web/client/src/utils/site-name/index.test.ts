import { describe, expect, it } from 'bun:test';
import { siteNameCandidates, siteNameProblem, toSiteName } from './index';

describe('site names', () => {
    it('turns any text into a web-address name', () => {
        expect(toSiteName("Mary's Café & Bakery")).toBe('marys-cafe-bakery');
        expect(toSiteName('  --Hello   World--  ')).toBe('hello-world');
        expect(toSiteName('a'.repeat(60))).toHaveLength(40);
    });

    it('explains names that cannot be used', () => {
        expect(siteNameProblem('ab')).toBe('tooShort');
        expect(siteNameProblem('www')).toBe('reserved');
        expect(siteNameProblem('-bad')).toBe('invalid');
        expect(siteNameProblem('good-name')).toBeNull();
    });

    it('suggests the project name first, then a unique variant', () => {
        expect(siteNameCandidates('My Bakery', 'ab12cd34-0000')).toEqual(['my-bakery', 'my-bakery-ab12cd']);
        expect(siteNameCandidates('New Project', 'ffeedd00')).toEqual(['new-project', 'new-project-ffeedd']);
        expect(siteNameCandidates('!!', 'ab12cd34')).toEqual(['site-ab12cd']);
        expect(siteNameCandidates('Admin', 'ab12cd34')).toEqual(['site-ab12cd']);
    });
});
