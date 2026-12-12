import { describe, expect, test } from 'bun:test';
import type { Provider } from '@onlook/code-provider';
import { RouterType } from '@onlook/models';
import { LATHE_OID_BABEL_PLUGIN } from '@onlook/parser';
import { getLayoutPath, prepareExpoWebBuild } from '../../src/components/store/editor/sandbox/preload-script';

/** A provider backed by a map of files: just enough for readFile/writeFile. */
function fakeProvider(files: Record<string, string>) {
    const store = new Map(Object.entries(files));
    const provider = {
        readFile: async ({ args }: { args: { path: string } }) => {
            const content = store.get(args.path);
            if (content === undefined) throw new Error(`ENOENT ${args.path}`);
            return { file: { path: args.path, content, type: 'text' } };
        },
        writeFile: async ({ args }: { args: { path: string; content: string } }) => {
            store.set(args.path, args.content);
            return { success: true };
        },
    } as unknown as Provider;
    return { provider, store };
}

const EXPO = { type: RouterType.EXPO, basePath: 'src/app' };

describe('prepareExpoWebBuild', () => {
    test('creates the root HTML, the oid plugin and a babel config for a bare project', async () => {
        const { provider, store } = fakeProvider({ 'package.json': '{"dependencies":{"expo":"~58.1.1"}}' });
        await prepareExpoWebBuild(provider, EXPO);
        expect(store.get('src/app/+html.tsx')).toContain('useServerDocumentContext');
        expect(store.get('src/app/+html.tsx')).toContain('id="onlook-preload-script"');
        expect(store.get('lathe-oid-babel.js')).toBe(LATHE_OID_BABEL_PLUGIN);
        expect(store.get('babel.config.js')).toContain('./lathe-oid-babel.js');
    });

    test('edits an existing NativeWind project in place and is idempotent', async () => {
        const { provider, store } = fakeProvider({
            'src/app/+html.tsx': `export default function Root({ children }) {
    return (
        <html>
            <head />
            <body>{children}</body>
        </html>
    );
}
`,
            'babel.config.js': `module.exports = function (api) {
    api.cache(true);
    return { presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'] };
};
`,
        });
        await prepareExpoWebBuild(provider, EXPO);
        const html = store.get('src/app/+html.tsx');
        const babel = store.get('babel.config.js');
        expect(html).toMatch(/<head>\s*<script[^>]*onlook-preload-script/);
        expect(babel).toContain('nativewind/babel');
        expect(babel).toContain('./lathe-oid-babel.js');

        await prepareExpoWebBuild(provider, EXPO);
        expect(store.get('src/app/+html.tsx')).toBe(html);
        expect(store.get('babel.config.js')).toBe(babel);
    });

    test('has no Next.js layout for fonts to edit', async () => {
        expect(await getLayoutPath(EXPO, async () => true)).toBeNull();
    });
});
