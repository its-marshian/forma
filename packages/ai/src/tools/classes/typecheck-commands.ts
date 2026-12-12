/**
 * Commands the typecheck tool runs in the sandbox. Kept apart from the tool so they can be tested
 * without the editor.
 */

/** The project's own TypeScript when installed; Expo sandboxes have Node but no Bun. */
export const TYPECHECK_COMMAND =
    'if [ -x node_modules/.bin/tsc ]; then node_modules/.bin/tsc --noEmit; ' +
    'elif command -v bunx >/dev/null 2>&1; then bunx tsc --noEmit; ' +
    'else npx --yes tsc --noEmit; fi';

/**
 * HTML elements compile fine in a React Native project (React's types allow them) but crash on a
 * phone. Lowercase JSX tags that are HTML elements, in the app's own source folders.
 */
const HTML_TAGS = [
    'div', 'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'button', 'img', 'ul', 'ol', 'li',
    'section', 'header', 'footer', 'main', 'nav', 'article', 'aside', 'form', 'input', 'label',
    'textarea', 'select', 'option', 'table', 'br', 'hr', 'strong', 'em',
];

export const NATIVE_HTML_CHECK_COMMAND =
    `grep -rnE --include='*.tsx' --include='*.jsx' '<(${HTML_TAGS.join('|')})([[:space:]]|>|/>|$)' ` +
    `src app components 2>/dev/null | grep -v '/+html\.' | head -20 || true`;

/** Turns the grep output into an error for the AI, or null when the code is clean. */
export function nativeHtmlError(output: string): string | null {
    const lines = output
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
    if (lines.length === 0) return null;
    return [
        'HTML elements found in a React Native app. They compile but break on phones. Use React Native components instead (View for div/section, Text for p/span/h1, Pressable for button, Image for img, TextInput for input, Link from expo-router for a), and keep all text inside <Text>:',
        ...lines,
    ].join('\n');
}
