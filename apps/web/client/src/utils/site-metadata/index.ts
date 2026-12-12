/**
 * Reads and writes a Next.js root layout's `metadata` title and description (plan 2B item 8), for
 * the simple case where they are plain strings. Anything more involved (a title template, values
 * from code) is left to the AI.
 */

export interface SiteMetadata {
    title: string;
    description: string;
}

const METADATA_START = /export\s+const\s+metadata\s*(?::\s*Metadata\s*)?=\s*\{/;
const STRING = String.raw`(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\`(?:[^\`\\$]|\\.)*\`)`;

/** The `{ … }` of `export const metadata = { … }`, found by matching braces. */
function metadataBlock(source: string): { start: number; end: number } | null {
    const match = METADATA_START.exec(source);
    if (!match) return null;
    const open = match.index + match[0].length - 1;
    let depth = 0;
    for (let i = open; i < source.length; i++) {
        const char = source[i];
        if (char === '{') depth++;
        else if (char === '}' && --depth === 0) return { start: open, end: i + 1 };
    }
    return null;
}

const unquote = (literal: string): string => {
    const body = literal.slice(1, -1);
    return body.replace(/\\(.)/g, (_, c: string) => (c === 'n' ? '\n' : c));
};

const quote = (text: string): string => JSON.stringify(text.replace(/\s+/g, ' ').trim());

/** A top-level `key: value` inside the block: the value's text, and whether it is a plain string. */
function findKey(block: string, key: string): { index: number; length: number; value: string | null } | null {
    // Only keys at the block's own level: skip anything inside nested braces (e.g. openGraph.title).
    let depth = 0;
    for (let i = 1; i < block.length - 1; i++) {
        const char = block[i];
        if (char === '{' || char === '[') depth++;
        else if (char === '}' || char === ']') depth--;
        else if (depth === 0 && block.startsWith(key, i) && /[\s,{]/.test(block[i - 1] ?? '')) {
            const rest = block.slice(i);
            const plain = new RegExp(String.raw`^${key}\s*:\s*(${STRING})`).exec(rest);
            if (plain?.[1]) return { index: i, length: plain[0].length, value: unquote(plain[1]) };
            if (new RegExp(String.raw`^${key}\s*:`).test(rest)) return { index: i, length: 0, value: null };
        }
    }
    return null;
}

/** The title and description, or null when they aren't plain strings we can safely change. */
export function readSiteMetadata(source: string): SiteMetadata | null {
    if (/^\s*['"]use client['"]/.test(source)) return null;
    const range = metadataBlock(source);
    if (!range) return { title: '', description: '' };
    const block = source.slice(range.start, range.end);
    const title = findKey(block, 'title');
    const description = findKey(block, 'description');
    if ((title && title.value === null) || (description && description.value === null)) return null;
    return { title: title?.value ?? '', description: description?.value ?? '' };
}

/** The layout with the new title and description, or null when it needs the AI to change it. */
export function writeSiteMetadata(source: string, metadata: SiteMetadata): string | null {
    if (readSiteMetadata(source) === null) return null;
    const range = metadataBlock(source);
    if (!range) {
        // No metadata yet: add it after the imports.
        const declaration = `\nexport const metadata = {\n    title: ${quote(metadata.title)},\n    description: ${quote(metadata.description)},\n};\n`;
        const imports = [...source.matchAll(/^import[^;]*;?\s*$/gm)];
        const last = imports[imports.length - 1];
        const at = last ? (last.index ?? 0) + last[0].length : 0;
        return source.slice(0, at) + '\n' + declaration + source.slice(at);
    }

    let block = source.slice(range.start, range.end);
    for (const key of ['title', 'description'] as const) {
        const found = findKey(block, key);
        const entry = `${key}: ${quote(metadata[key])}`;
        if (found) {
            block = block.slice(0, found.index) + entry + block.slice(found.index + found.length);
        } else {
            const indent = /\n(\s+)\S/.exec(block)?.[1] ?? '    ';
            block = `{\n${indent}${entry},` + block.slice(1);
        }
    }
    return source.slice(0, range.start) + block + source.slice(range.end);
}
