import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

/**
 * Finds controls that keyboard and screen-reader users can't use (WCAG 2.1: 2.1.1 Keyboard, 4.1.2 Name, Role, Value):
 * - `unnamed-button`: a `<button>`/`<Button>` whose only content is icons, with no aria-label, aria-labelledby,
 *   title or screen-reader text. A tooltip doesn't count: it describes, it doesn't name.
 * - `click-only`: a `div`/`span`/`li`/`img`/`p` with `onClick` but no role, so it can't be reached or
 *   announced (give it a real `<button>`, or role + tabIndex + key handling).
 */

export const SRC = path.resolve(import.meta.dir, '../../src');
export const BASELINE_PATH = path.resolve(import.meta.dir, 'controls-baseline.json');

const SKIPPED = ['stories/', 'server/', 'app/api/', 'app/webhook/'];
const BUTTONS = new Set(['button', 'Button']);
const NAME_ATTRIBUTES = new Set(['aria-label', 'aria-labelledby', 'title']);
const CLICK_ONLY_TAGS = new Set(['div', 'span', 'li', 'img', 'p', 'section', 'td', 'tr']);

export interface Finding {
    file: string;
    line: number;
    kind: 'unnamed-button' | 'click-only';
    snippet: string;
}

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        const rel = path.relative(SRC, full).replaceAll('\\', '/');
        if (statSync(full).isDirectory()) {
            return SKIPPED.some((s) => `${rel}/`.startsWith(s)) ? [] : sourceFiles(full);
        }
        if (!name.endsWith('.tsx') || /\.(test|stories)\.tsx$/.test(name)) return [];
        return [full];
    });
}

function tagName(node: ts.JsxOpeningLikeElement): string {
    return node.tagName.getText();
}

function attributes(node: ts.JsxOpeningLikeElement): Map<string, ts.JsxAttribute> {
    const map = new Map<string, ts.JsxAttribute>();
    for (const prop of node.attributes.properties) {
        if (ts.isJsxAttribute(prop)) map.set(prop.name.getText(), prop);
    }
    return map;
}

function hasSpread(node: ts.JsxOpeningLikeElement): boolean {
    return node.attributes.properties.some(ts.isJsxSpreadAttribute);
}

/** An element that renders only a picture: `<Icons.X />`, `<XIcon />`, lucide-style `<Plus />` imports, `<svg>`. */
function isIconElement(node: ts.JsxElement | ts.JsxSelfClosingElement, iconNames: Set<string>): boolean {
    const opening = ts.isJsxElement(node) ? node.openingElement : node;
    const name = tagName(opening);
    if (name === 'svg' || name.startsWith('Icons.') || /Icon$/.test(name) || iconNames.has(name)) return true;
    return false;
}

/** True when the children give the button a name a screen reader can read (text, expressions, sr-only spans). */
function hasTextContent(children: ts.NodeArray<ts.JsxChild>, iconNames: Set<string>): boolean {
    for (const child of children) {
        if (ts.isJsxText(child)) {
            if (child.text.trim()) return true;
        } else if (ts.isJsxExpression(child)) {
            if (child.expression) return true; // may be text; give it the benefit of the doubt
        } else if (ts.isJsxElement(child)) {
            if (isIconElement(child, iconNames)) continue;
            const attrs = attributes(child.openingElement);
            if (attrs.has('aria-label')) return true;
            if (hasTextContent(child.children, iconNames)) return true;
        } else if (ts.isJsxSelfClosingElement(child)) {
            if (isIconElement(child, iconNames)) continue;
            if (attributes(child).has('aria-label') || attributes(child).has('alt')) return true;
            if (!/^[A-Z]/.test(tagName(child))) continue; // e.g. <img /> without alt, <br />
            return true; // an unknown component may render text
        } else if (ts.isJsxFragment(child)) {
            if (hasTextContent(child.children, iconNames)) return true;
        }
    }
    return false;
}

/** Names imported from icon libraries (lucide-react, @radix-ui/react-icons, react-icons). */
function iconImports(sf: ts.SourceFile): Set<string> {
    const names = new Set<string>();
    for (const stmt of sf.statements) {
        if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier)) continue;
        if (!/^(lucide-react|@radix-ui\/react-icons|react-icons)/.test(stmt.moduleSpecifier.text)) continue;
        const bindings = stmt.importClause?.namedBindings;
        if (bindings && ts.isNamedImports(bindings)) bindings.elements.forEach((e) => names.add(e.name.text));
    }
    return names;
}

export function scanFile(file: string): Finding[] {
    const source = readFileSync(file, 'utf8');
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const rel = path.relative(SRC, file).replaceAll('\\', '/');
    const iconNames = iconImports(sf);
    const findings: Finding[] = [];
    const add = (node: ts.Node, kind: Finding['kind']) =>
        findings.push({
            file: rel,
            line: sf.getLineAndCharacterOfPosition(node.getStart()).line + 1,
            kind,
            snippet: node.getText().replace(/\s+/g, ' ').slice(0, 120),
        });

    const visit = (node: ts.Node) => {
        if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
            const opening = ts.isJsxElement(node) ? node.openingElement : node;
            const name = tagName(opening);
            const attrs = attributes(opening);
            if (BUTTONS.has(name) && !hasSpread(opening) && !attrs.has('asChild')) {
                const named = [...NAME_ATTRIBUTES].some((a) => attrs.has(a));
                const children = ts.isJsxElement(node) ? node.children : undefined;
                if (!named && (!children || !hasTextContent(children, iconNames))) add(opening, 'unnamed-button');
            }
            const onClick = attrs.get('onClick')?.initializer?.getText() ?? '';
            // Wrappers that only keep clicks from reaching the canvas aren't controls.
            const onlyStopsPropagation = /^\{\s*\(?\w*\)?\s*=>\s*\{?\s*\w+\.stopPropagation\(\);?\s*\}?\s*\}$/.test(onClick);
            if (CLICK_ONLY_TAGS.has(name) && attrs.has('onClick') && !onlyStopsPropagation && !attrs.has('role') && !hasSpread(opening)) {
                add(opening, 'click-only');
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(sf);
    return findings;
}

export function scanApp(): Finding[] {
    return sourceFiles(SRC).flatMap(scanFile);
}

export function countByFile(findings: Finding[]): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const f of findings) counts[f.file] = (counts[f.file] ?? 0) + 1;
    return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

if (import.meta.main) {
    const findings = scanApp();
    if (process.argv.includes('--baseline')) {
        writeFileSync(BASELINE_PATH, `${JSON.stringify(countByFile(findings), null, 4)}\n`);
        console.log(`baseline: ${findings.length} findings`);
    } else {
        for (const f of findings) console.log(`${f.kind}\t${f.file}:${f.line}\t${f.snippet}`);
        const byKind = findings.reduce<Record<string, number>>((a, f) => ({ ...a, [f.kind]: (a[f.kind] ?? 0) + 1 }), {});
        console.log(byKind);
    }
}
