import type { DomElement } from '@onlook/models';
import {
    getAstFromContent,
    getContentFromAst,
    t,
    traverse,
    type T,
} from '@onlook/parser';
import { getOidFromJsxElement } from '@onlook/parser/src/code-edit/helpers';
import type { EditorEngine } from '../engine';

/**
 * Plain attribute edits (an image's src, a link's href) for Simple mode's on-page editing
 * (plan 2B item 3). Changes are pushed as a `write-code` action, so undo restores the file exactly.
 */

/** What the code says for an attribute: a plain string, something computed in code, or missing. */
export type JsxAttributeValue =
    | { kind: 'string'; value: string }
    | { kind: 'expression' }
    | { kind: 'missing' };

interface LoadedElement {
    path: string;
    content: string;
    ast: T.File;
    node: T.JSXElement;
}

async function loadElement(editorEngine: EditorEngine, el: DomElement): Promise<LoadedElement | null> {
    if (!el.oid) return null;
    const codeEditor = editorEngine.fileSystem;
    const metadata = await codeEditor.getJsxElementMetadata(el.oid);
    if (!metadata) return null;
    const content = await codeEditor.readFile(metadata.path);
    if (typeof content !== 'string') return null;
    const ast = getAstFromContent(content);
    if (!ast) return null;

    let node: T.JSXElement | null = null;
    traverse(ast, {
        JSXElement(path) {
            if (getOidFromJsxElement(path.node.openingElement) === el.oid) {
                node = path.node;
                path.stop();
            }
        },
    });
    if (!node) return null;
    return { path: metadata.path, content, ast, node };
}

function findAttribute(node: T.JSXElement, key: string): T.JSXAttribute | undefined {
    return node.openingElement.attributes.find(
        (attr): attr is T.JSXAttribute => t.isJSXAttribute(attr) && attr.name.name === key,
    );
}

function readValue(attr: T.JSXAttribute | undefined): JsxAttributeValue {
    if (!attr) return { kind: 'missing' };
    if (t.isStringLiteral(attr.value)) return { kind: 'string', value: attr.value.value };
    if (
        t.isJSXExpressionContainer(attr.value) &&
        t.isTemplateLiteral(attr.value.expression) &&
        attr.value.expression.expressions.length === 0
    ) {
        return { kind: 'string', value: attr.value.expression.quasis[0]?.value.cooked ?? '' };
    }
    return { kind: 'expression' };
}

export async function readJsxAttribute(
    editorEngine: EditorEngine,
    el: DomElement,
    key: string,
): Promise<JsxAttributeValue | null> {
    const loaded = await loadElement(editorEngine, el);
    if (!loaded) return null;
    return readValue(findAttribute(loaded.node, key));
}

/**
 * True when the element's children in code are only plain text, so typing in place can safely
 * replace them. (The preview's own `isChildTextEditable` check is a stub that always says yes.)
 */
export async function isPlainTextInCode(editorEngine: EditorEngine, el: DomElement): Promise<boolean> {
    const loaded = await loadElement(editorEngine, el);
    if (!loaded) return false;
    let hasText = false;
    for (const child of loaded.node.children) {
        if (t.isJSXText(child)) {
            if (child.value.trim()) hasText = true;
            continue;
        }
        if (t.isJSXExpressionContainer(child) && t.isStringLiteral(child.expression)) {
            if (child.expression.value.trim()) hasText = true;
            continue;
        }
        return false;
    }
    return hasText;
}

/**
 * Sets string attributes on the element in code. Refuses (returns false) when an attribute is
 * computed in code, such as `href={item.href}` inside a list, because changing it here would
 * change every item at once; those changes go to the AI instead.
 */
export async function setJsxAttributes(
    editorEngine: EditorEngine,
    el: DomElement,
    values: Record<string, string>,
): Promise<boolean> {
    const loaded = await loadElement(editorEngine, el);
    if (!loaded) return false;

    for (const [key, value] of Object.entries(values)) {
        const existing = findAttribute(loaded.node, key);
        if (readValue(existing).kind === 'expression') return false;
        if (existing) {
            existing.value = t.stringLiteral(value);
        } else {
            loaded.node.openingElement.attributes.push(
                t.jsxAttribute(t.jsxIdentifier(key), t.stringLiteral(value)),
            );
        }
    }

    const generated = await getContentFromAst(loaded.ast, loaded.content);
    if (generated === loaded.content) return true;
    await editorEngine.history.push({
        type: 'write-code',
        diffs: [{ path: loaded.path, original: loaded.content, generated }],
    });
    return true;
}
