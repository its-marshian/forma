import { describe, expect, it } from 'bun:test';
import { elementLabel, htmlTagOf } from './react-native';

describe('React Native element names', () => {
    it('treats a Text like a paragraph and an Image like an img', () => {
        expect(htmlTagOf({ tagName: 'DIV', nativeName: 'Text' })).toBe('p');
        expect(htmlTagOf({ tagName: 'DIV', nativeName: 'Image' })).toBe('img');
        expect(htmlTagOf({ tagName: 'DIV', nativeName: 'Pressable' })).toBe('button');
    });

    it('falls back to the real tag', () => {
        expect(htmlTagOf({ tagName: 'H1' })).toBe('h1');
        expect(htmlTagOf({ tagName: 'DIV', nativeName: null })).toBe('div');
        expect(htmlTagOf({ tagName: 'DIV', nativeName: 'SomethingNew' })).toBe('div');
    });

    it('labels by component name when there is one', () => {
        expect(elementLabel({ tagName: 'DIV', nativeName: 'Pressable' })).toBe('Pressable');
        expect(elementLabel({ tagName: 'BUTTON' })).toBe('button');
    });
});
