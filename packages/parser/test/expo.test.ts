import { describe, expect, test } from 'bun:test';
import { ONLOOK_PRELOAD_SCRIPT_SRC } from '@onlook/constants';
import {
    addLatheOidBabelPlugin,
    EXPO_BABEL_CONFIG,
    getAstFromContent,
    getContentFromAst,
    getExpoHtmlTemplate,
    getExpoMajorVersion,
    injectExpoPreloadScript,
} from 'src';

async function edit(content: string, change: (ast: NonNullable<ReturnType<typeof getAstFromContent>>) => boolean) {
    const ast = getAstFromContent(content);
    if (!ast) throw new Error('parse failed');
    const changed = change(ast);
    return { changed, content: await getContentFromAst(ast, content) };
}

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

const HTML_WITHOUT_SCRIPT = `import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <ScrollViewStyleReset />
            </head>
            <body>{children}</body>
        </html>
    );
}
`;

describe('Expo root HTML', () => {
    test('adds the preload script to <head>', async () => {
        const { changed, content } = await edit(HTML_WITHOUT_SCRIPT, injectExpoPreloadScript);
        expect(changed).toBe(true);
        expect(count(content, `src="${ONLOOK_PRELOAD_SCRIPT_SRC}"`)).toBe(1);
        expect(content.indexOf('onlook-preload-script')).toBeLessThan(content.indexOf('</head>'));
        expect(content).not.toContain('next/script');
    });

    test('leaves a file that already has it alone', async () => {
        const once = (await edit(HTML_WITHOUT_SCRIPT, injectExpoPreloadScript)).content;
        const twice = await edit(once, injectExpoPreloadScript);
        expect(twice.changed).toBe(false);
        expect(count(twice.content, 'id="onlook-preload-script"')).toBe(1);
    });

    test('replaces a stale CDN copy', async () => {
        const stale = HTML_WITHOUT_SCRIPT.replace(
            '<ScrollViewStyleReset />',
            '<ScrollViewStyleReset />\n<script type="module" src="https://cdn.jsdelivr.net/gh/onlook-dev/onlook@main/apps/web/client/public/onlook-preload-script.js" />',
        );
        const { changed, content } = await edit(stale, injectExpoPreloadScript);
        expect(changed).toBe(true);
        expect(content).not.toContain('cdn.jsdelivr.net');
        expect(count(content, `src="${ONLOOK_PRELOAD_SCRIPT_SRC}"`)).toBe(1);
    });

    test('adds a <head> when there is none', async () => {
        const noHead = HTML_WITHOUT_SCRIPT.replace(/<head>[\s\S]*<\/head>/, '');
        const { changed, content } = await edit(noHead, injectExpoPreloadScript);
        expect(changed).toBe(true);
        expect(content).toMatch(/<head>\s*<script[^>]*onlook-preload-script/);
    });

    test('the template parses and already has the script', async () => {
        for (const version of [58, 54, null]) {
            const template = getExpoHtmlTemplate(version);
            expect((await edit(template, injectExpoPreloadScript)).changed).toBe(false);
            expect(template.includes('useServerDocumentContext')).toBe(version !== 54);
        }
    });

    test('reads the Expo major version', () => {
        expect(getExpoMajorVersion('{"dependencies":{"expo":"~58.1.1"}}')).toBe(58);
        expect(getExpoMajorVersion('{"dependencies":{"expo":"^54.0.0"}}')).toBe(54);
        expect(getExpoMajorVersion('{"dependencies":{}}')).toBeNull();
        expect(getExpoMajorVersion('not json')).toBeNull();
    });
});

describe('Expo babel config', () => {
    const NATIVEWIND = `module.exports = function (api) {
    api.cache(true);
    return {
        presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    };
};
`;

    test('adds a plugins array with the oid plugin', async () => {
        const { changed, content } = await edit(NATIVEWIND, addLatheOidBabelPlugin);
        expect(changed).toBe(true);
        expect(content).toMatch(/plugins: \[["']\.\/lathe-oid-babel\.js["']\]/);
        expect(content).toContain('nativewind/babel');
    });

    test('appends to existing plugins once', async () => {
        const withPlugins = NATIVEWIND.replace("'nativewind/babel'],", "'nativewind/babel'],\n        plugins: ['react-native-reanimated/plugin'],");
        const first = await edit(withPlugins, addLatheOidBabelPlugin);
        expect(first.content).toMatch(/'react-native-reanimated\/plugin',\s*["']\.\/lathe-oid-babel\.js["']/);
        expect((await edit(first.content, addLatheOidBabelPlugin)).changed).toBe(false);
    });

    test('the default config already includes it', async () => {
        expect((await edit(EXPO_BABEL_CONFIG, addLatheOidBabelPlugin)).changed).toBe(false);
    });
});
