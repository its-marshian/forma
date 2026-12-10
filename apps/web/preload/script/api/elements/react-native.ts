/**
 * React Native for Web renders every component as a plain div (or input/img/a), so the layers
 * panel would show "div" for a View, a Text and a Pressable alike. RN Web marks its elements with
 * its own classes (`css-view-…`, `css-text-…`), which tell the components apart. Checked against
 * react-native-web 0.21 (Expo SDK 58) in the Milestone 4 spike.
 */

export interface RnWebElement {
    tagName: string;
    classList: readonly string[];
    tabIndex: string | null;
    children: readonly { tagName: string; classList: readonly string[]; type?: string | null }[];
}

const hasPrefix = (classes: readonly string[], prefix: string) => classes.some((c) => c.startsWith(prefix));

/** The React Native component an RN Web element came from, or null for ordinary HTML. */
export function reactNativeName(el: RnWebElement): string | null {
    const tag = el.tagName.toLowerCase();
    const classes = el.classList;
    if (hasPrefix(classes, 'css-textinput-')) return 'TextInput';
    const isText = hasPrefix(classes, 'css-text-');
    const isView = hasPrefix(classes, 'css-view-');
    if (!isText && !isView) return null;
    // Expo Router's <Link> (and RN Web's href) render an anchor.
    if (tag === 'a') return 'Link';
    if (isText) return 'Text';
    if (hasPrefix(classes, 'r-WebkitOverflowScrolling-')) return 'ScrollView';
    if (el.children.some((child) => hasPrefix(child.classList, 'css-accessibilityImage-'))) return 'Image';
    if (el.children.some((child) => child.tagName.toLowerCase() === 'input' && child.type === 'checkbox')) return 'Switch';
    // Pressable, TouchableOpacity and friends are focusable views.
    if (el.tabIndex === '0') return 'Pressable';
    return 'View';
}

export function reactNativeNameOf(node: Element): string | null {
    // Cheap check first: most pages are not React Native.
    if (typeof node.className !== 'string' || !node.className.includes('css-')) return null;
    return reactNativeName({
        tagName: node.tagName,
        classList: Array.from(node.classList),
        tabIndex: node.getAttribute('tabindex'),
        children: Array.from(node.children, (child) => ({
            tagName: child.tagName,
            classList: Array.from(child.classList),
            type: child.getAttribute('type'),
        })),
    });
}

/**
 * Inserted React Native components are drawn on the canvas as the HTML RN Web would render, with
 * RN's default flex layout, until the app reloads with the real component.
 */
const NATIVE_PREVIEW: Record<string, { tag: string; style?: Record<string, string> }> = {
    View: { tag: 'div', style: { display: 'flex', 'flex-direction': 'column', position: 'relative' } },
    Pressable: { tag: 'div', style: { display: 'flex', 'flex-direction': 'column', position: 'relative', cursor: 'pointer' } },
    ScrollView: { tag: 'div', style: { display: 'flex', 'flex-direction': 'column', overflow: 'auto' } },
    Text: { tag: 'div', style: { 'white-space': 'pre-wrap' } },
    Image: { tag: 'img', style: { 'object-fit': 'cover' } },
    TextInput: { tag: 'input' },
};

export function nativePreviewOf(tagName: string): { tag: string; style: Record<string, string> } | null {
    const preview = NATIVE_PREVIEW[tagName];
    return preview ? { tag: preview.tag, style: preview.style ?? {} } : null;
}
