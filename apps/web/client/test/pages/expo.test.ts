import { describe, expect, test } from 'bun:test';
import type { FileEntry } from '@onlook/file-system';
import type { PageNode } from '@onlook/models';
import {
    buildExpoPageTree,
    createExpoScreen,
    deleteExpoScreen,
    duplicateExpoScreen,
    expoRouteOf,
    expoScreensFromFiles,
    listExpoScreens,
    renameExpoScreen,
    type ExpoSandbox,
} from '../../src/components/store/editor/pages/expo';

/** In-memory files: path → content. Folders exist when some file is inside them. */
class FakeSandbox implements ExpoSandbox {
    constructor(public files: Map<string, string>) {}
    async readDir(dir: string): Promise<FileEntry[]> {
        const seen = new Map<string, FileEntry>();
        for (const path of this.files.keys()) {
            if (!path.startsWith(dir + '/')) continue;
            const [name, ...rest] = path.slice(dir.length + 1).split('/');
            if (name) seen.set(name, { name, path: `${dir}/${name}`, isDirectory: rest.length > 0 });
        }
        return [...seen.values()];
    }
    async writeFile(path: string, content: string) {
        this.files.set(path, content);
    }
    async rename(oldPath: string, newPath: string) {
        for (const [path, content] of [...this.files]) {
            if (path === oldPath || path.startsWith(oldPath + '/')) {
                this.files.delete(path);
                this.files.set(newPath + path.slice(oldPath.length), content);
            }
        }
    }
    async copyFile(path: string, targetPath: string) {
        this.files.set(targetPath, this.files.get(path) ?? '');
    }
    async deleteFile(path: string) {
        this.files.delete(path);
    }
    async deleteDirectory(path: string) {
        for (const file of [...this.files.keys()]) if (file.startsWith(path + '/')) this.files.delete(file);
    }
}

const BASE = 'src/app';
const sandboxWith = (...files: string[]) => new FakeSandbox(new Map(files.map((f) => [`${BASE}/${f}`, `// ${f}`])));
const filesOf = (s: FakeSandbox) => [...s.files.keys()].map((f) => f.slice(BASE.length + 1)).sort();
const paths = (nodes: PageNode[]): unknown[] => nodes.map((n) => (n.children?.length ? [n.path, paths(n.children)] : n.path));

describe('Expo Router routes', () => {
    test('maps files to routes', () => {
        expect(expoRouteOf('index.tsx')).toBe('/');
        expect(expoRouteOf('about.tsx')).toBe('/about');
        expect(expoRouteOf('(tabs)/index.tsx')).toBe('/');
        expect(expoRouteOf('(tabs)/settings.tsx')).toBe('/settings');
        expect(expoRouteOf('blog/index.tsx')).toBe('/blog');
        expect(expoRouteOf('blog/[slug].tsx')).toBe('/blog/[slug]');
        expect(expoRouteOf('about.web.tsx')).toBe('/about');
    });

    test('skips layouts, special files and non-code files', () => {
        for (const file of ['_layout.tsx', '(tabs)/_layout.tsx', '+html.tsx', '+not-found.tsx', 'api+api.ts', 'logo.png', 'styles.css']) {
            expect(expoRouteOf(file)).toBeNull();
        }
    });

    test('a route defined twice keeps the plain file', () => {
        expect(expoScreensFromFiles(['about.web.tsx', 'about.tsx'])).toEqual([{ route: '/about', file: 'about.tsx' }]);
    });

    test('builds the pages tree under Home, with folders without a screen as containers', async () => {
        const sandbox = sandboxWith(
            '_layout.tsx',
            '+html.tsx',
            '(tabs)/_layout.tsx',
            '(tabs)/index.tsx',
            '(tabs)/settings.tsx',
            'about.tsx',
            'blog/[slug].tsx',
        );
        const tree = buildExpoPageTree(await listExpoScreens(sandbox, BASE));
        expect(tree).toHaveLength(1);
        expect(tree[0]?.name).toBe('Home');
        expect(tree[0]?.isRoot).toBe(true);
        expect(paths(tree)).toEqual([['/', ['/about', '/settings', ['/blog', ['/blog/[slug]']]]]]);
        const blog = tree[0]?.children?.find((n) => n.path === '/blog');
        expect(blog?.name).toBe('blog');
    });
});

describe('Expo Router page changes', () => {
    test('creates a screen file', async () => {
        const sandbox = sandboxWith('index.tsx');
        await createExpoScreen(sandbox, BASE, 'pricing');
        expect(filesOf(sandbox)).toEqual(['index.tsx', 'pricing.tsx']);
        expect(sandbox.files.get(`${BASE}/pricing.tsx`)).toContain("from 'react-native'");
        await expect(createExpoScreen(sandbox, BASE, 'pricing')).rejects.toThrow('already exists');
    });

    test('creating a route that exists inside a group is refused', async () => {
        const sandbox = sandboxWith('(tabs)/settings.tsx');
        await expect(createExpoScreen(sandbox, BASE, 'settings')).rejects.toThrow('already exists');
    });

    test('renames a screen and the screens under it', async () => {
        const sandbox = sandboxWith('index.tsx', 'about.tsx', 'about/team.tsx', '(tabs)/settings.web.tsx');
        await renameExpoScreen(sandbox, BASE, '/about', 'company');
        expect(filesOf(sandbox)).toEqual(['(tabs)/settings.web.tsx', 'company.tsx', 'company/team.tsx', 'index.tsx']);
        await renameExpoScreen(sandbox, BASE, '/settings', 'prefs');
        expect(filesOf(sandbox)).toContain('(tabs)/prefs.web.tsx');
    });

    test('renames a folder screen by its folder', async () => {
        const sandbox = sandboxWith('blog/index.tsx', 'blog/[slug].tsx');
        await renameExpoScreen(sandbox, BASE, '/blog', 'news');
        expect(filesOf(sandbox)).toEqual(['news/[slug].tsx', 'news/index.tsx']);
    });

    test('never renames or deletes Home', async () => {
        const sandbox = sandboxWith('(tabs)/index.tsx');
        await expect(renameExpoScreen(sandbox, BASE, '/', 'start')).rejects.toThrow('root');
        await expect(deleteExpoScreen(sandbox, BASE, '/', false)).rejects.toThrow('root');
    });

    test('deletes a screen, or a screen with everything under it', async () => {
        const sandbox = sandboxWith('index.tsx', 'about.tsx', 'blog/index.tsx', 'blog/[slug].tsx');
        await deleteExpoScreen(sandbox, BASE, '/about', false);
        expect(filesOf(sandbox)).toEqual(['blog/[slug].tsx', 'blog/index.tsx', 'index.tsx']);
        await deleteExpoScreen(sandbox, BASE, '/blog', true);
        expect(filesOf(sandbox)).toEqual(['index.tsx']);
    });

    test('duplicates next to the original', async () => {
        const sandbox = sandboxWith('(tabs)/index.tsx', '(tabs)/settings.tsx', 'blog/index.tsx');
        await duplicateExpoScreen(sandbox, BASE, '/settings', 'settings');
        await duplicateExpoScreen(sandbox, BASE, '/settings', 'settings');
        await duplicateExpoScreen(sandbox, BASE, '/', '');
        await duplicateExpoScreen(sandbox, BASE, '/blog', 'blog');
        expect(filesOf(sandbox)).toEqual([
            '(tabs)/index.tsx',
            '(tabs)/landing-page-copy.tsx',
            '(tabs)/settings-copy-1.tsx',
            '(tabs)/settings-copy.tsx',
            '(tabs)/settings.tsx',
            'blog-copy.tsx',
            'blog/index.tsx',
        ]);
    });
});
