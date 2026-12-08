import { describe, expect, test } from 'bun:test';
import { getDirectJsxChildOids } from '../src';

describe('getDirectJsxChildOids', () => {
    test('lists direct JSX children in order', () => {
        const code = `<div data-oid="p">
            <main data-oid="a"><span data-oid="nested" /></main>
            text
            <section data-oid="b" />
        </div>`;
        expect(getDirectJsxChildOids(code)).toEqual(['a', 'b']);
    });

    test('skips expression children and marks fragments as null', () => {
        const code = `<ul data-oid="p">
            {items.map((i) => <li data-oid="item" key={i} />)}
            <></>
            <li data-oid="last" />
        </ul>`;
        expect(getDirectJsxChildOids(code)).toEqual([null, 'last']);
    });

    test('a component that only renders {children} has no direct children', () => {
        expect(getDirectJsxChildOids(`<body data-oid="b">{children}</body>`)).toEqual([]);
    });

    test('returns null for code that is not a JSX element', () => {
        expect(getDirectJsxChildOids('const x = 1')).toBeNull();
    });
});
