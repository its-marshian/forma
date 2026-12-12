/**
 * React Native Web renders components as divs. The preload script names them (`nativeName`);
 * here they map to the HTML element they behave like, so the editor picks the right tools
 * (text tools for a Text, image tools for an Image) and the right icon.
 */
export const NATIVE_HTML_TAG: Record<string, string> = {
    View: 'div',
    Text: 'p',
    Image: 'img',
    Pressable: 'button',
    Link: 'a',
    TextInput: 'input',
    Switch: 'input',
    ScrollView: 'section',
};

interface Tagged {
    tagName: string;
    nativeName?: string | null;
}

/** The lower-case HTML tag an element behaves like. */
export function htmlTagOf(element: Tagged): string {
    return ((element.nativeName && NATIVE_HTML_TAG[element.nativeName]) || element.tagName).toLowerCase();
}

/** What to call the element in the UI: `Text` for React Native, `<p>` style tag names otherwise. */
export function elementLabel(element: Tagged): string {
    return element.nativeName || element.tagName.toLowerCase();
}
