import { BOOLEAN_ATTRIBUTES, HTML_FROM_JSX, VOID_TAGS } from './attributes';
import type { SectionNode } from './types';

const escapeHtml = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** HTML for a piece, to show it in a preview. Not for code: scripts never appear in the trees. */
export function toHtml(node: SectionNode): string {
    const attributes = [
        ...(node.className ? [['class', node.className] as const] : []),
        ...Object.entries(node.attrs ?? {}).map(([key, value]) => [HTML_FROM_JSX[key] ?? key, value] as const),
    ]
        .map(([key, value]) => (BOOLEAN_ATTRIBUTES.has(key) || value === '' ? ` ${key}` : ` ${key}="${escapeHtml(value)}"`))
        .join('');
    if (VOID_TAGS.has(node.tag)) return `<${node.tag}${attributes}>`;
    const content = node.text !== undefined ? escapeHtml(node.text) : (node.children ?? []).map(toHtml).join('');
    return `<${node.tag}${attributes}>${content}</${node.tag}>`;
}

const jsxText = (text: string) => (/[{}<>&\n]/.test(text) ? `{${JSON.stringify(text)}}` : text);
const jsxAttribute = (key: string, value: string) =>
    BOOLEAN_ATTRIBUTES.has(key) ? ` ${key}` : ` ${key}="${value.replace(/"/g, '&quot;')}"`;

/** JSX for a piece, to write into a page. */
export function toJsx(node: SectionNode, depth = 0): string {
    const pad = '    '.repeat(depth);
    const attributes = [
        ...(node.className ? [jsxAttribute('className', node.className)] : []),
        ...Object.entries(node.attrs ?? {}).map(([key, value]) => jsxAttribute(key, value)),
    ].join('');
    const children = node.children ?? [];
    if (VOID_TAGS.has(node.tag) || (node.text === undefined && children.length === 0)) {
        return `${pad}<${node.tag}${attributes} />`;
    }
    if (node.text !== undefined) {
        return `${pad}<${node.tag}${attributes}>${jsxText(node.text)}</${node.tag}>`;
    }
    return [`${pad}<${node.tag}${attributes}>`, ...children.map((child) => toJsx(child, depth + 1)), `${pad}</${node.tag}>`].join('\n');
}
