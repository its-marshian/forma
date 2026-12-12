import type { CodeMove } from '@onlook/models/actions';

import type { NodePath, T } from '../packages';
import { t } from '../packages';
import { getAstFromContent } from '../parse';
import { addKeyToElement, getOidFromJsxElement, jsxFilter } from './helpers';

/**
 * The oids of the JSX elements written directly inside an element's source (what
 * `moveElementInNode` reorders), in order. Fragments count as children but have no oid (null).
 * Returns null when the code is not a single JSX element.
 */
export function getDirectJsxChildOids(elementCode: string): (string | null)[] | null {
    const ast = getAstFromContent(`(${elementCode});`);
    const statement = ast?.program.body[0];
    if (!statement || !t.isExpressionStatement(statement) || !t.isJSXElement(statement.expression)) {
        return null;
    }
    return statement.expression.children
        .filter(jsxFilter)
        .map((child) => (t.isJSXElement(child) ? getOidFromJsxElement(child.openingElement) : null));
}

export function moveElementInNode(path: NodePath<T.JSXElement>, element: CodeMove): void {
    const children = path.node.children;
    const jsxElements = children.filter(jsxFilter).map((child) => {
        return child;
    });

    const elementToMove = jsxElements.find((child) => {
        if (child.type !== 'JSXElement' || !child.openingElement) {
            return false;
        }
        const oid = getOidFromJsxElement(child.openingElement);
        return oid === element.oid;
    });

    if (!elementToMove) {
        console.error('Element not found for move');
        return;
    }

    addKeyToElement(elementToMove);

    const targetIndex = Math.min(element.location.index, jsxElements.length);
    const targetChild = jsxElements[targetIndex];
    if (!targetChild) {
        console.error('Target child not found');
        return;
    }
    const targetChildIndex = children.indexOf(targetChild);
    const originalIndex = children.indexOf(elementToMove);

    // Move to new location
    children.splice(originalIndex, 1);
    children.splice(targetChildIndex, 0, elementToMove);
}
