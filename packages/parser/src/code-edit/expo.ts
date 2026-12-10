import { DEPRECATED_PRELOAD_SCRIPT_SRCS, ONLOOK_PRELOAD_SCRIPT_SRC } from '@onlook/constants';

import type { T } from '../packages';
import { t, traverse } from '../packages';

/**
 * Expo Router projects (mobile apps). Their web build has no Next.js layout: the root HTML is
 * `app/+html.tsx`, which only renders on the server, so the preload script is a plain `<script>`
 * in its `<head>`. See the Milestone 4 spike (`apps/web/server/scripts/expo-spike.ts`).
 */

export const EXPO_HTML_FILE = '+html.tsx';
export const LATHE_OID_BABEL_FILE = 'lathe-oid-babel.js';
const PRELOAD_SCRIPT_ID = 'onlook-preload-script';

/**
 * Root HTML for a project without one. From SDK 58 it must render `headNodes`/`bodyNodes`, or the
 * app's own scripts and CSS are left out of the page; older SDKs inject them themselves.
 */
export function getExpoHtmlTemplate(expoMajorVersion: number | null): string {
    const modern = expoMajorVersion === null || expoMajorVersion >= 58;
    const imports = modern
        ? `import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';`
        : `import { ScrollViewStyleReset } from 'expo-router/html';`;
    const context = modern
        ? `\n    const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();`
        : '';
    return `${imports}
import type { PropsWithChildren } from 'react';

// The root HTML of the web build (the canvas and browsers). Phones don't use this file.
export default function Root({ children }: PropsWithChildren) {${context}
    return (
        <html lang="en"${modern ? ' {...htmlAttributes}' : ''}>
            <head>
                <meta charSet="utf-8" />
                <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
                <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
                <ScrollViewStyleReset />
                <script type="module" src="${ONLOOK_PRELOAD_SCRIPT_SRC}" id="${PRELOAD_SCRIPT_ID}" />${modern ? '\n                {headNodes}' : ''}
            </head>
            <body${modern ? ' {...bodyAttributes}' : ''}>
                {children}${modern ? '\n                {bodyNodes}' : ''}
            </body>
        </html>
    );
}
`;
}

/** `^58.1.0`, `~58.1.1`, `58` → 58; anything unreadable → null. */
export function getExpoMajorVersion(packageJson: string): number | null {
    try {
        const pkg = JSON.parse(packageJson) as { dependencies?: Record<string, string> };
        const match = pkg.dependencies?.expo?.match(/(\d+)/);
        return match?.[1] ? Number(match[1]) : null;
    } catch {
        return null;
    }
}

function attributeValue(element: T.JSXOpeningElement, name: string): string | null {
    const attr = element.attributes.find(
        (a): a is T.JSXAttribute => t.isJSXAttribute(a) && t.isJSXIdentifier(a.name, { name }),
    );
    return attr && t.isStringLiteral(attr.value) ? attr.value.value : null;
}

function isPreloadScript(element: T.JSXOpeningElement): boolean {
    if (!t.isJSXIdentifier(element.name, { name: 'script' })) return false;
    const src = attributeValue(element, 'src');
    return (
        attributeValue(element, 'id') === PRELOAD_SCRIPT_ID ||
        src === ONLOOK_PRELOAD_SCRIPT_SRC ||
        (src !== null && DEPRECATED_PRELOAD_SCRIPT_SRCS.includes(src))
    );
}

function preloadScriptElement(): T.JSXElement {
    return t.jsxElement(
        t.jsxOpeningElement(
            t.jsxIdentifier('script'),
            [
                t.jsxAttribute(t.jsxIdentifier('type'), t.stringLiteral('module')),
                t.jsxAttribute(t.jsxIdentifier('src'), t.stringLiteral(ONLOOK_PRELOAD_SCRIPT_SRC)),
                t.jsxAttribute(t.jsxIdentifier('id'), t.stringLiteral(PRELOAD_SCRIPT_ID)),
            ],
            true,
        ),
        null,
        [],
        true,
    );
}

/**
 * Put the preload script in the `<head>` of an Expo `+html.tsx` (creating the `<head>` if needed)
 * and drop stale copies. Returns whether the file changed.
 */
export function injectExpoPreloadScript(ast: T.File): boolean {
    let current = 0;
    let stale = 0;
    traverse(ast, {
        JSXOpeningElement(path) {
            if (!isPreloadScript(path.node)) return;
            if (attributeValue(path.node, 'src') === ONLOOK_PRELOAD_SCRIPT_SRC && current === 0) current++;
            else stale++;
        },
    });
    if (current === 1 && stale === 0) return false;

    let removed = false;
    let seenCurrent = false;
    traverse(ast, {
        JSXElement(path) {
            if (!isPreloadScript(path.node.openingElement)) return;
            const isCurrent = attributeValue(path.node.openingElement, 'src') === ONLOOK_PRELOAD_SCRIPT_SRC;
            if (isCurrent && !seenCurrent) {
                seenCurrent = true;
                return;
            }
            path.remove();
            removed = true;
        },
    });
    if (seenCurrent) return removed;

    let injected = false;
    traverse(ast, {
        JSXElement(path) {
            const name = path.node.openingElement.name;
            if (injected || !t.isJSXIdentifier(name)) return;
            if (name.name === 'head') {
                if (path.node.openingElement.selfClosing) {
                    path.node.openingElement.selfClosing = false;
                    path.node.closingElement = t.jsxClosingElement(t.jsxIdentifier('head'));
                }
                path.node.children.push(t.jsxText('\n'), preloadScriptElement(), t.jsxText('\n'));
                injected = true;
                path.stop();
            }
        },
    });
    if (injected) return true;

    // No <head>: add one at the top of <html>.
    traverse(ast, {
        JSXElement(path) {
            if (injected || !t.isJSXIdentifier(path.node.openingElement.name, { name: 'html' })) return;
            const head = t.jsxElement(
                t.jsxOpeningElement(t.jsxIdentifier('head'), []),
                t.jsxClosingElement(t.jsxIdentifier('head')),
                [preloadScriptElement()],
                false,
            );
            path.node.children.unshift(t.jsxText('\n'), head);
            injected = true;
            path.stop();
        },
    });
    return injected;
}

/**
 * Babel plugin written into Expo projects. React Native Web drops unknown props, so `data-oid`
 * would never reach the DOM; on web builds only it becomes `dataSet={{ oid }}`, which RN Web
 * renders as `data-oid`. Phones and the project's source are unchanged.
 */
export const LATHE_OID_BABEL_PLUGIN = `// Added by Lathe so the canvas can find elements in the web build. Safe to keep; does nothing on phones.
module.exports = function latheOid(api) {
    const t = api.types;
    const platform = api.caller((caller) => caller && caller.platform);
    if (platform !== 'web') return { name: 'lathe-oid', visitor: {} };
    return {
        name: 'lathe-oid',
        visitor: {
            JSXAttribute(path) {
                const { node } = path;
                if (!t.isJSXIdentifier(node.name, { name: 'data-oid' }) || !t.isStringLiteral(node.value)) return;
                const opening = path.parentPath.node;
                // Lower-case tags are DOM elements (+html.tsx): they keep the plain attribute.
                if (t.isJSXIdentifier(opening.name) && /^[a-z]/.test(opening.name.name)) return;
                const hasDataSet = opening.attributes.some(
                    (a) => t.isJSXAttribute(a) && t.isJSXIdentifier(a.name, { name: 'dataSet' }),
                );
                if (hasDataSet) return;
                path.replaceWith(
                    t.jsxAttribute(
                        t.jsxIdentifier('dataSet'),
                        t.jsxExpressionContainer(t.objectExpression([t.objectProperty(t.identifier('oid'), node.value)])),
                    ),
                );
            },
        },
    };
};
`;

const PLUGIN_REF = `./${LATHE_OID_BABEL_FILE}`;

/** A babel.config.js for an Expo project that has none (SDK 50+ works without one). */
export const EXPO_BABEL_CONFIG = `module.exports = function (api) {
    api.cache(true);
    return {
        presets: ['babel-preset-expo'],
        plugins: ['${PLUGIN_REF}'],
    };
};
`;

/**
 * Add the Lathe oid plugin to an existing babel.config.js: the `plugins` array of the object that
 * has `presets`. Returns false when it's already there or the config has a shape we don't edit.
 */
export function addLatheOidBabelPlugin(ast: T.File): boolean {
    let config: T.ObjectExpression | null = null;
    traverse(ast, {
        ObjectExpression(path) {
            const hasPresets = path.node.properties.some(
                (p) => t.isObjectProperty(p) && t.isIdentifier(p.key, { name: 'presets' }),
            );
            if (hasPresets) {
                config = path.node;
                path.stop();
            }
        },
    });
    const target = config as T.ObjectExpression | null;
    if (!target) return false;

    const plugins = target.properties.find(
        (p): p is T.ObjectProperty => t.isObjectProperty(p) && t.isIdentifier(p.key, { name: 'plugins' }),
    );
    if (!plugins) {
        target.properties.push(
            t.objectProperty(t.identifier('plugins'), t.arrayExpression([t.stringLiteral(PLUGIN_REF)])),
        );
        return true;
    }
    if (!t.isArrayExpression(plugins.value)) return false;
    const already = plugins.value.elements.some(
        (e) => t.isStringLiteral(e) && e.value.includes('lathe-oid-babel'),
    );
    if (already) return false;
    plugins.value.elements.push(t.stringLiteral(PLUGIN_REF));
    return true;
}
