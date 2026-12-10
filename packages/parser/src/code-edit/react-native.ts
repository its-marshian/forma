import type { CodeAction, CodeInsert } from '@onlook/models/actions';
import { CodeActionType } from '@onlook/models/actions';

import type { T } from '../packages';
import { t } from '../packages';

/**
 * React Native components the editor can insert, and where they come from. Inserted elements use
 * them as tag names (`<View>`, `<Text>`); the file then needs the import.
 */
export const REACT_NATIVE_COMPONENTS = new Set([
    'View',
    'Text',
    'Image',
    'Pressable',
    'ScrollView',
    'TextInput',
]);

export const SELF_CLOSING_NATIVE = new Set(['Image', 'TextInput']);

/** Tag names of React Native components among the inserted elements, children included. */
export function insertedNativeComponents(actions: CodeAction[]): Set<string> {
    const names = new Set<string>();
    const visit = (insert: CodeInsert) => {
        if (REACT_NATIVE_COMPONENTS.has(insert.tagName)) names.add(insert.tagName);
        insert.children?.forEach(visit);
    };
    for (const action of actions) {
        if (action.type === CodeActionType.INSERT && !action.codeBlock) visit(action);
    }
    return names;
}

function boundAtTopLevel(ast: T.File, name: string): boolean {
    for (const statement of ast.program.body) {
        if (t.isImportDeclaration(statement)) {
            if (statement.specifiers.some((s) => s.local.name === name)) return true;
        } else if (t.isFunctionDeclaration(statement) || t.isClassDeclaration(statement)) {
            if (statement.id?.name === name) return true;
        } else if (t.isVariableDeclaration(statement)) {
            if (statement.declarations.some((d) => t.isIdentifier(d.id) && d.id.name === name)) return true;
        }
    }
    return false;
}

/**
 * Adds `import { View, Text } from 'react-native'` for components the file uses but does not
 * import yet, extending an existing `react-native` import when there is one. Names the file
 * already defines or imports from elsewhere are left alone.
 */
export function addReactNativeImports(ast: T.File, names: Iterable<string>): boolean {
    const missing = [...new Set(names)].filter((name) => !boundAtTopLevel(ast, name)).sort();
    if (missing.length === 0) return false;

    const specifiers = missing.map((name) => t.importSpecifier(t.identifier(name), t.identifier(name)));
    const existing = ast.program.body.find(
        (s): s is T.ImportDeclaration =>
            t.isImportDeclaration(s) &&
            s.source.value === 'react-native' &&
            s.importKind !== 'type' &&
            !s.specifiers.some((sp) => t.isImportNamespaceSpecifier(sp)),
    );
    if (existing) {
        existing.specifiers.push(...specifiers);
        return true;
    }

    const declaration = t.importDeclaration(specifiers, t.stringLiteral('react-native'));
    const body = ast.program.body;
    let index = 0;
    // Right after the last import, so imports stay together.
    for (let i = 0; i < body.length; i++) {
        if (t.isImportDeclaration(body[i])) index = i + 1;
    }
    body.splice(index, 0, declaration);
    return true;
}

/** RN Image takes `source={{ uri }}`, not `src`. */
export function nativeAttribute(tagName: string, key: string, value: string): T.JSXAttribute | null {
    if (tagName === 'Image' && key === 'src') {
        return t.jsxAttribute(
            t.jsxIdentifier('source'),
            t.jsxExpressionContainer(t.objectExpression([t.objectProperty(t.identifier('uri'), t.stringLiteral(value))])),
        );
    }
    return null;
}
