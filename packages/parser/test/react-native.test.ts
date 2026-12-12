import { describe, expect, test } from 'bun:test';
import { CssToTailwindTranslator } from '@onlook/utility';
import { addOidsToAst, getAstFromContent, getContentFromAst, transformAst } from 'src';

/**
 * Milestone 4 spike: the code side of visual editing works unchanged on an Expo Router screen
 * (React Native components styled with NativeWind classes).
 */
const SCREEN = `import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export default function Home() {
    return (
        <View className="flex-1 items-center justify-center bg-white px-6">
            <Text className="text-3xl font-bold text-slate-900">Hello from Lathe</Text>
            <Link href="/about" asChild>
                <Pressable className="mt-6 rounded-xl bg-blue-600 px-5 py-3">
                    <Text className="font-semibold text-white">About</Text>
                </Pressable>
            </Link>
        </View>
    );
}
`;

function oidOf(content: string, text: string): string {
    const line = content.split('\n').find((l) => l.includes(text));
    const oid = line?.match(/data-oid="([^"]+)"/)?.[1];
    if (!oid) throw new Error(`No oid on the line with ${text}`);
    return oid;
}

describe('React Native screens', () => {
    test('every component gets an oid', async () => {
        const ast = getAstFromContent(SCREEN);
        if (!ast) throw new Error('parse failed');
        expect(addOidsToAst(ast).modified).toBe(true);
        const content = await getContentFromAst(ast, SCREEN);
        for (const tag of ['<View', '<Text', '<Link', '<Pressable']) {
            const lines = content.split('\n').filter((line) => line.includes(tag));
            expect(lines.length).toBeGreaterThan(0);
            for (const line of lines) expect(line).toContain('data-oid=');
        }
    });

    test('a colour change from the style panel becomes a NativeWind class on that Text only', async () => {
        const ast = getAstFromContent(SCREEN);
        if (!ast) throw new Error('parse failed');
        addOidsToAst(ast);
        const withOids = await getContentFromAst(ast, SCREEN);
        const oid = oidOf(withOids, 'Hello from Lathe');

        // What the style panel sends for "colour → #dc2626" (see editor/code/tailwind.ts).
        const classes = CssToTailwindTranslator(`.x { color: #dc2626; }`).data.map((r) => r.resultVal);
        expect(classes).toEqual(['text-[#dc2626]']);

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
                        attributes: { className: classes.join(' ') },
                        textContent: null,
                        overrideClasses: false,
                        structureChanges: [],
                    },
                ],
            ]),
        );
        const result = await getContentFromAst(edited, withOids);
        const title = result.split('\n').find((line) => line.includes('Hello from Lathe'));
        expect(title).toContain('className="text-3xl font-bold text-[#dc2626]"');
        expect(title).not.toContain('text-slate-900');
        // The button label keeps its own colour.
        expect(result.split('\n').find((line) => line.includes('>About<'))).toContain('text-white');
    });
});
