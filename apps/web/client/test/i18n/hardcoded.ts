import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

/**
 * Finds user-facing text written straight into the app's code instead of `messages/*.json`:
 * JSX text, text attributes people see or hear (placeholder, title, alt, aria-label, label…)
 * and toast messages. Marketing pages are English by decision and left out, as are stories,
 * their `*-presentation.tsx` copies, and tests.
 */

export const SRC = path.resolve(import.meta.dir, '../../src');

/** Folders (relative to src, forward slashes) that are not scanned, with the reason. */
export const SKIPPED_DIRS: Record<string, string> = {
    'app/_components': 'Marketing pages: English only.',
    'app/about': 'Marketing page.',
    'app/faq': 'Marketing page.',
    'app/features': 'Marketing page.',
    'app/pricing': 'Marketing page.',
    'app/privacy-policy': 'Legal page, English only.',
    'app/terms-of-service': 'Legal page, English only.',
    'app/see-a-demo': 'Marketing page.',
    'app/site-map': 'Marketing page.',
    'app/workflows': 'Marketing page.',
    'app/api': 'Server routes: no UI.',
    'app/webhook': 'Server routes: no UI.',
    stories: 'Storybook fixtures.',
    server: 'Server code: no UI.',
};
export const SKIPPED_FILES = new Set(['app/page.tsx', 'app/layout.tsx', 'app/seo.ts', 'app/sitemap.ts', 'app/fonts.ts']);

const TEXT_ATTRIBUTES = new Set(['placeholder', 'title', 'alt', 'aria-label', 'aria-description', 'label', 'tooltip', 'description']);
const TOAST_METHODS = new Set(['success', 'error', 'info', 'warning', 'loading', 'message']);

export interface Finding {
    file: string;
    line: number;
    kind: 'jsx-text' | 'attribute' | 'toast';
    text: string;
}

/** Text a person reads: has a letter and isn't a code-looking token (class names, ids, symbols). */
export function isProse(text: string): boolean {
    const t = text.replace(/\s+/g, ' ').trim();
    if (!/[A-Za-z]{2,}/.test(t)) return false;
    // Single tokens that are identifiers, units, brand or format names (e.g. "px", "PNG", "Lathe").
    if (/^[A-Za-z][\w.-]*$/.test(t) && !/^[A-Z][a-z]+$/.test(t) && t.length <= 4) return false;
    if (/^(px|rem|em|%|vh|vw|auto|none|PNG|JPG|SVG|PDF|URL|HTML|CSS|JSX|TSX|Lathe|GitHub|Expo|Next\.js|Tailwind|ID|OK)$/i.test(t)) return false;
    // Example domains and email addresses.
    if (/^[\w.+-]*@?[\w-]+\.[a-z]{2,}$/i.test(t)) return false;
    // Keyboard shortcuts and file paths.
    if (/^(⌘|Ctrl|Alt|Shift|Esc)\b/.test(t) || /^[./~][\w./-]+$/.test(t)) return false;
    return true;
}

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        const rel = path.relative(SRC, full).replaceAll('\\', '/');
        if (statSync(full).isDirectory()) return rel in SKIPPED_DIRS ? [] : sourceFiles(full);
        if (SKIPPED_FILES.has(rel) || /\.(test|stories)\.tsx?$|-presentation\.tsx$/.test(name)) return [];
        return /\.tsx?$/.test(name) ? [full] : [];
    });
}

function stringValue(node: ts.Node | undefined): string | null {
    if (!node) return null;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isTemplateExpression(node)) return node.head.text + node.templateSpans.map((s) => s.literal.text).join(' ');
    if (ts.isJsxExpression(node)) return stringValue(node.expression);
    return null;
}

/** Strings a JSX expression can render: `{cond ? 'A' : 'B'}`, `{name || 'Untitled'}`. */
function renderedStrings(node: ts.Expression): ts.Expression[] {
    if (ts.isParenthesizedExpression(node)) return renderedStrings(node.expression);
    if (ts.isConditionalExpression(node)) return [...renderedStrings(node.whenTrue), ...renderedStrings(node.whenFalse)];
    if (ts.isBinaryExpression(node) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(node.operatorToken.kind)) {
        return renderedStrings(node.right);
    }
    return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node) ? [node] : [];
}

function isToastCall(call: ts.CallExpression): boolean {
    const callee = call.expression;
    if (ts.isIdentifier(callee)) return callee.text === 'toast';
    return (
        ts.isPropertyAccessExpression(callee) &&
        ts.isIdentifier(callee.expression) &&
        callee.expression.text === 'toast' &&
        TOAST_METHODS.has(callee.name.text)
    );
}

export function scanFile(file: string): Finding[] {
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const rel = path.relative(SRC, file).replaceAll('\\', '/');
    const findings: Finding[] = [];
    const add = (node: ts.Node, kind: Finding['kind'], text: string) => {
        if (!isProse(text)) return;
        const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        findings.push({ file: rel, line, kind, text: text.replace(/\s+/g, ' ').trim() });
    };
    const visit = (node: ts.Node) => {
        if (ts.isJsxText(node)) add(node, 'jsx-text', node.text);
        else if (ts.isJsxExpression(node) && node.expression && ts.isJsxElement(node.parent) || ts.isJsxExpression(node) && node.expression && ts.isJsxFragment(node.parent)) {
            for (const literal of renderedStrings(node.expression!)) add(literal, 'jsx-text', stringValue(literal) ?? '');
        } else if (ts.isJsxAttribute(node) && TEXT_ATTRIBUTES.has(node.name.getText(source))) {
            const init = node.initializer;
            if (init && ts.isJsxExpression(init) && init.expression) {
                for (const literal of renderedStrings(init.expression)) add(literal, 'attribute', stringValue(literal) ?? '');
            } else {
                const value = init && stringValue(init);
                if (value) add(node, 'attribute', value);
            }
        } else if (ts.isCallExpression(node) && isToastCall(node)) {
            const value = stringValue(node.arguments[0]);
            if (value) add(node, 'toast', value);
            const options = node.arguments[1];
            if (options && ts.isObjectLiteralExpression(options)) {
                for (const prop of options.properties) {
                    if (ts.isPropertyAssignment(prop) && prop.name.getText(source) === 'description') {
                        const desc = stringValue(prop.initializer);
                        if (desc) add(prop, 'toast', desc);
                    }
                }
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(source);
    return findings;
}

export function scanApp(): Finding[] {
    return sourceFiles(SRC).flatMap(scanFile);
}

export const BASELINE_PATH = path.resolve(import.meta.dir, 'hardcoded-baseline.json');

/** Strings per file, for the baseline: files not yet moved to `messages/*.json`. */
export function countByFile(findings: Finding[]): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const f of [...findings].sort((a, b) => a.file.localeCompare(b.file))) counts[f.file] = (counts[f.file] ?? 0) + 1;
    return counts;
}

if (import.meta.main) {
    const findings = scanApp();
    if (process.argv.includes('--baseline')) {
        await Bun.write(BASELINE_PATH, JSON.stringify(countByFile(findings), null, 4) + '\n');
        console.log(`baseline: ${findings.length} strings`);
        process.exit(0);
    }
    const byFile = new Map<string, Finding[]>();
    for (const f of findings) byFile.set(f.file, [...(byFile.get(f.file) ?? []), f]);
    for (const [file, list] of [...byFile.entries()].sort((a, b) => b[1].length - a[1].length)) {
        console.log(`${list.length.toString().padStart(4)}  ${file}`);
        if (process.argv.includes('--all')) for (const f of list) console.log(`        ${f.line} ${f.kind}: ${f.text.slice(0, 90)}`);
    }
    console.log(`${findings.length} strings in ${byFile.size} files`);
}
