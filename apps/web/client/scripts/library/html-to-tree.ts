/**
 * Turns a library piece's HTML (HyperUI's examples) into the element tree the editor inserts and
 * the AI reads. Written for that well-formed, formatted markup, not for arbitrary web pages.
 *
 * - Attribute names become the JSX names (class → className, stroke-width → strokeWidth…).
 * - `data-*`, `style`, event and script-only attributes are dropped; scripts and comments too.
 * - Text next to elements gets a <span>, because a node holds either text or children.
 */
import { BOOLEAN_ATTRIBUTES, JSX_FROM_HTML, VOID_TAGS } from '../../src/utils/library/attributes';
import type { SectionNode } from '../../src/utils/library/types';

interface RawElement {
    tag: string;
    attrs: Record<string, string>;
    children: (RawElement | string)[];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', middot: '·', hellip: '…', mdash: '—', ndash: '–', rarr: '→', larr: '←', times: '×', check: '✓' };

export function decodeEntities(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
        if (body[0] === '#') {
            const code = body[1]?.toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : match;
        }
        return ENTITIES[body.toLowerCase()] ?? match;
    });
}

const RAW_TEXT_TAGS = new Set(['script', 'style']);
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** A small tolerant HTML parser: elements, attributes, text; comments and the doctype are skipped. */
export function parseHtml(html: string): RawElement {
    const root: RawElement = { tag: '#root', attrs: {}, children: [] };
    const stack: RawElement[] = [root];
    let i = 0;
    while (i < html.length) {
        const top = stack[stack.length - 1]!;
        if (html.startsWith('<!--', i)) {
            const end = html.indexOf('-->', i + 4);
            i = end === -1 ? html.length : end + 3;
        } else if (html.startsWith('<!', i) || html.startsWith('<?', i)) {
            const end = html.indexOf('>', i);
            i = end === -1 ? html.length : end + 1;
        } else if (html.startsWith('</', i)) {
            const end = html.indexOf('>', i);
            const name = html.slice(i + 2, end === -1 ? html.length : end).trim().toLowerCase();
            const at = stack.map((element) => element.tag).lastIndexOf(name);
            if (at > 0) stack.length = at;
            i = end === -1 ? html.length : end + 1;
        } else if (html[i] === '<' && /[a-zA-Z]/.test(html[i + 1] ?? '')) {
            const match = /^<([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/.exec(html.slice(i, i + 20000));
            if (!match) {
                top.children.push(html[i]!);
                i++;
                continue;
            }
            const tag = match[1]!.toLowerCase();
            const rawAttrs = match[2]!.replace(/\/\s*$/, '');
            const attrs: Record<string, string> = {};
            for (const attr of rawAttrs.matchAll(ATTRIBUTE)) {
                attrs[attr[1]!] = decodeEntities(attr[2] ?? attr[3] ?? attr[4] ?? '');
            }
            const element: RawElement = { tag, attrs, children: [] };
            top.children.push(element);
            i += match[0].length;
            const selfClosing = /\/\s*>$/.test(match[0]) || VOID_TAGS.has(tag);
            if (RAW_TEXT_TAGS.has(tag)) {
                const close = html.toLowerCase().indexOf(`</${tag}`, i);
                const end = html.indexOf('>', close === -1 ? i : close);
                i = end === -1 ? html.length : end + 1;
            } else if (!selfClosing) {
                stack.push(element);
            }
        } else {
            const next = html.indexOf('<', i + 1);
            const end = next === -1 ? html.length : next;
            top.children.push(html.slice(i, end));
            i = end;
        }
    }
    return root;
}

const DROPPED_TAGS = new Set(['script', 'style', 'link', 'meta', 'title', 'head', 'noscript']);
const DROPPED_ATTRIBUTES = new Set(['style', 'closedby', 'xmlns:xlink', 'role-description']);

function convertAttributes(tag: string, attrs: Record<string, string>): { className?: string; attrs?: Record<string, string> } {
    let className: string | undefined;
    const out: Record<string, string> = {};
    for (const [name, rawValue] of Object.entries(attrs)) {
        const lower = name.toLowerCase();
        if (lower.startsWith('data-') || lower.startsWith('on') || DROPPED_ATTRIBUTES.has(lower)) continue;
        if (lower === 'class') {
            className = rawValue.split(/\s+/).filter(Boolean).join(' ') || undefined;
            continue;
        }
        let key = name === 'viewBox' ? name : (JSX_FROM_HTML[lower] ?? name);
        if (tag === 'input' && lower === 'value') key = 'defaultValue';
        if (lower === 'checked') key = 'defaultChecked';
        if (tag === 'option' && lower === 'selected') continue;
        out[key] = BOOLEAN_ATTRIBUTES.has(key) || (key === 'open' || key === 'hidden') ? 'true' : rawValue;
    }
    return { className, attrs: Object.keys(out).length ? out : undefined };
}

function convert(element: RawElement, preserveSpace: boolean): SectionNode {
    const keepSpace = preserveSpace || element.tag === 'pre';
    const { className, attrs } = convertAttributes(element.tag, element.attrs);
    const node: SectionNode = { tag: element.tag, ...(className ? { className } : {}), ...(attrs ? { attrs } : {}) };

    const meaningful = element.children.filter((child) => typeof child !== 'string' || keepSpace || child.trim() !== '');
    const elements = meaningful.filter((child): child is RawElement => typeof child !== 'string' && !DROPPED_TAGS.has(child.tag));
    const texts = meaningful.filter((child): child is string => typeof child === 'string');
    const clean = (text: string) => (keepSpace ? decodeEntities(text) : decodeEntities(text).replace(/\s+/g, ' ').trim());

    if (VOID_TAGS.has(element.tag) || element.tag === 'textarea') return node;
    if (elements.length === 0) {
        const text = texts.map(clean).join('');
        if (text) node.text = text;
        return node;
    }
    node.children = meaningful.flatMap((child): SectionNode[] => {
        if (typeof child === 'string') {
            const text = clean(child);
            return text ? [{ tag: 'span', text }] : [];
        }
        return DROPPED_TAGS.has(child.tag) ? [] : [convert(child, keepSpace)];
    });
    return node;
}

function findBody(root: RawElement): RawElement {
    const walk = (element: RawElement): RawElement | null => {
        if (element.tag === 'body') return element;
        for (const child of element.children) {
            if (typeof child !== 'string') {
                const found = walk(child);
                if (found) return found;
            }
        }
        return null;
    };
    return walk(root) ?? root;
}

/** The piece's page-body markup as one element tree (several top-level elements get a wrapper div). */
export function bodyToTree(html: string): SectionNode | null {
    const body = convert(findBody(parseHtml(html)), false);
    const top = body.children ?? [];
    if (top.length === 0) return null;
    return top.length === 1 ? top[0]! : { tag: 'div', children: top };
}

export function pageTitle(html: string): string {
    return decodeEntities(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() ?? '');
}

export function usesScript(html: string): boolean {
    const body = html.slice(html.indexOf('<body'));
    return /<script/i.test(body);
}
