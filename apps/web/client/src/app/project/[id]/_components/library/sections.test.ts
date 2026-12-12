import { describe, expect, it } from 'bun:test';
import { SECTIONS, withBrandTokens, type SectionNode } from './sections';

const allClasses = (node: SectionNode): string[] => [
    ...(node.className?.split(/\s+/).filter(Boolean) ?? []),
    ...(node.children ?? []).flatMap(allClasses),
];

describe('withBrandTokens', () => {
    it('leaves no neutral colours or fixed corners behind', () => {
        for (const section of Object.values(SECTIONS)) {
            const classes = allClasses(withBrandTokens(section));
            expect(classes.filter((c) => /zinc|white|rounded-(full|lg|2xl|3xl)$/.test(c))).toEqual([]);
        }
    });

    it('keeps light buttons inside a brand-coloured box readable', () => {
        const cta = withBrandTokens(SECTIONS.cta);
        const classes = allClasses(cta);
        expect(classes).toContain('bg-brand');
        expect(classes).toContain('text-brand-foreground');
        expect(classes).toContain('bg-surface');
        expect(classes).toContain('text-ink');
    });
});
