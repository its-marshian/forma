import { describe, expect, it } from 'bun:test';
import { REACT_NATIVE_COMPONENTS } from '@onlook/parser';
import type { SectionNode } from './sections';
import { NATIVE_COMPONENTS } from './native-components';

const walk = (node: SectionNode, visit: (node: SectionNode, parent: SectionNode | null) => void, parent: SectionNode | null = null) => {
    visit(node, parent);
    node.children?.forEach((child) => walk(child, visit, node));
};

describe('mobile components', () => {
    it('only use React Native components the parser knows how to import', () => {
        for (const component of Object.values(NATIVE_COMPONENTS)) {
            walk(component, (node) => expect(REACT_NATIVE_COMPONENTS.has(node.tag)).toBe(true));
        }
    });

    it('keep all text inside a Text, as React Native requires', () => {
        for (const component of Object.values(NATIVE_COMPONENTS)) {
            walk(component, (node) => {
                if (node.text) expect(node.tag).toBe('Text');
            });
        }
    });
});
