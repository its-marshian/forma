import { describe, expect, test } from 'bun:test';
import { CodeActionType, type CodeInsert } from '@onlook/models/actions';
import { addOidsToAst, addReactNativeImports, getAstFromContent, getContentFromAst, transformAst } from 'src';

const SCREEN = `import { Link } from 'expo-router';
import { Text } from 'react-native';

export default function Home() {
    return (
        <Text className="text-xl">Hello</Text>
    );
}
`;

const WRAPPED = `import { Text, View } from 'react-native';

export default function Home() {
    return (
        <View className="flex-1">
            <Text>Hello</Text>
        </View>
    );
}
`;

const insert = (tagName: string, extra: Partial<CodeInsert> = {}): CodeInsert => ({
    type: CodeActionType.INSERT,
    oid: `new-${tagName.toLowerCase()}`,
    tagName,
    attributes: {},
    textContent: null,
    pasteParams: null,
    codeBlock: null,
    children: [],
    location: { type: 'append', targetDomId: 'x', targetOid: 'x' },
    ...extra,
});

async function insertInto(code: string, inserted: CodeInsert): Promise<string> {
    const ast = getAstFromContent(code);
    if (!ast) throw new Error('parse failed');
    addOidsToAst(ast);
    const withOids = await getContentFromAst(ast, code);
    const oid = withOids.match(/<View[^>]*data-oid="([^"]+)"/)?.[1];
    if (!oid) throw new Error('no View oid');
    const edited = getAstFromContent(withOids);
    if (!edited) throw new Error('parse failed');
    transformAst(
        edited,
        new Map([
            [
                oid,
                {
                    oid,
                    branchId: 'b',
                    attributes: {},
                    textContent: null,
                    overrideClasses: false,
                    structureChanges: [inserted],
                },
            ],
        ]),
    );
    return getContentFromAst(edited, withOids);
}

describe('inserting React Native components', () => {
    test('a dropped button is written as Pressable + Text and Pressable gets imported', async () => {
        const result = await insertInto(
            WRAPPED,
            insert('Pressable', {
                attributes: { className: 'rounded-xl bg-blue-600 px-5 py-3' },
                children: [insert('Text', { textContent: 'Continue', attributes: { className: 'text-white' } })],
            }),
        );
        expect(result).toContain("import { Text, View, Pressable } from 'react-native';");
        expect(result).toMatch(/<Pressable className="rounded-xl bg-blue-600 px-5 py-3"[^>]*>\s*<Text className="text-white"[^>]*>Continue<\/Text>\s*<\/Pressable>/);
    });

    test('Image gets source={{ uri }} and closes itself', async () => {
        const result = await insertInto(WRAPPED, insert('Image', { attributes: { src: 'https://example.com/a.jpg', className: 'h-40 w-full' } }));
        expect(result).toMatch(/source=\{\{\s*uri: "https:\/\/example\.com\/a\.jpg"\s*\}\}/);
        expect(result).not.toContain('src=');
        expect(result).toMatch(/<Image[^>]*\/>/);
        expect(result).toContain('Image } from \'react-native\'');
    });

    test('adds a react-native import when the file has none', async () => {
        const ast = getAstFromContent(`import { Link } from 'expo-router';\n\nexport default function A() { return null; }\n`);
        if (!ast) throw new Error('parse failed');
        expect(addReactNativeImports(ast, ['View', 'Text'])).toBe(true);
        const result = await getContentFromAst(ast, '');
        expect(result).toMatch(/import \{ Link \} from 'expo-router';\s*import \{ Text, View \} from ["']react-native["'];/);
    });

    test('leaves names the file already has alone', async () => {
        const ast = getAstFromContent(SCREEN.replace("import { Link } from 'expo-router';", "import { View } from './my-view';"));
        if (!ast) throw new Error('parse failed');
        expect(addReactNativeImports(ast, ['View', 'Text'])).toBe(false);
    });

    test('web elements need no imports', async () => {
        const code = WRAPPED;
        const result = await insertInto(code, insert('div', { attributes: { className: 'p-4' } }));
        expect(result).toContain("import { Text, View } from 'react-native';");
    });
});
