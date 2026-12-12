import { describe, expect, it } from 'bun:test';
import { reactNativeName, type RnWebElement } from './react-native';

// Real markup from react-native-web 0.21 (Expo SDK 58), recorded in the Milestone 4 spike.
const el = (tagName: string, classes: string, extra: Partial<RnWebElement> = {}): RnWebElement => ({
    tagName,
    classList: classes.split(' ').filter(Boolean),
    tabIndex: null,
    children: [],
    ...extra,
});

describe('reactNativeName', () => {
    it('names each React Native component', () => {
        expect(reactNativeName(el('div', 'css-view-g5y9jx'))).toBe('View');
        expect(reactNativeName(el('div', 'css-text-146c3p1 text-lg'))).toBe('Text');
        expect(reactNativeName(el('input', 'css-textinput-11aywtz'))).toBe('TextInput');
        expect(reactNativeName(el('textarea', 'css-textinput-11aywtz'))).toBe('TextInput');
        expect(
            reactNativeName(el('div', 'css-view-g5y9jx r-WebkitOverflowScrolling-150rngu r-overflowY-1rnoaur')),
        ).toBe('ScrollView');
        expect(
            reactNativeName(
                el('div', 'css-view-g5y9jx r-overflow-1udh08x', {
                    children: [
                        { tagName: 'div', classList: ['css-view-g5y9jx'] },
                        { tagName: 'img', classList: ['css-accessibilityImage-9pa8cd'] },
                    ],
                }),
            ),
        ).toBe('Image');
        expect(reactNativeName(el('div', 'css-view-g5y9jx r-cursor-1loqt21', { tabIndex: '0' }))).toBe('Pressable');
        expect(
            reactNativeName(
                el('div', 'css-view-g5y9jx r-cursor-1loqt21', {
                    children: [{ tagName: 'input', classList: [], type: 'checkbox' }],
                }),
            ),
        ).toBe('Switch');
        expect(reactNativeName(el('a', 'css-view-g5y9jx r-cursor-1loqt21 mt-6', { tabIndex: '0' }))).toBe('Link');
        expect(reactNativeName(el('a', 'css-text-146c3p1'))).toBe('Link');
    });

    it('leaves ordinary HTML alone', () => {
        expect(reactNativeName(el('div', 'flex items-center'))).toBeNull();
        expect(reactNativeName(el('section', ''))).toBeNull();
    });
});
