import { describe, expect, it } from 'bun:test';
import { detectProject, findImportableApps, isAppFolder, packageJsonPaths } from '../../src/utils/git/detect-project';

const pkg = (dependencies: Record<string, string>, devDependencies: Record<string, string> = {}) =>
    JSON.stringify({ name: 'x', dependencies, devDependencies });

describe('detectProject', () => {
    it('opens Next.js websites', () => {
        expect(detectProject(pkg({ next: '15.0.0', react: '19.0.0' }, { tailwindcss: '4' }))).toEqual({
            supported: true,
            kind: 'nextjs',
            hasTailwind: true,
        });
        expect(detectProject(pkg({ next: '15.0.0', react: '19.0.0' }))).toEqual({
            supported: true,
            kind: 'nextjs',
            hasTailwind: false,
        });
    });

    it('opens Expo apps, even with web support', () => {
        expect(detectProject(pkg({ expo: '~53.0.0', react: '19.0.0', 'react-dom': '19.0.0', nativewind: '4' }))).toEqual({
            supported: true,
            kind: 'expo',
            hasTailwind: true,
        });
    });

    it('explains what it cannot open', () => {
        expect(detectProject(null)).toEqual({ supported: false, reason: 'no-package' });
        expect(detectProject('{ not json')).toEqual({ supported: false, reason: 'no-package' });
        expect(detectProject('[]')).toEqual({ supported: false, reason: 'no-package' });
        expect(detectProject(pkg({ react: '19.0.0', vite: '6' }))).toEqual({ supported: false, reason: 'other-react' });
        expect(detectProject(pkg({ vue: '3' }))).toEqual({ supported: false, reason: 'not-react' });
    });
});

describe('apps in folders (monorepos)', () => {
    it('reads package.json files from the top and up to three folders down, skipping the rest', () => {
        const tree = [
            'apps/web/package.json',
            'package.json',
            'node_modules/next/package.json',
            'apps/web/node_modules/x/package.json',
            '.github/package.json',
            'a/b/c/d/package.json',
            'packages/ui/package.json',
            'apps/web/src/page.tsx',
        ];
        expect(packageJsonPaths(tree)).toEqual(['package.json', 'apps/web/package.json', 'packages/ui/package.json']);
        expect(packageJsonPaths(tree, 1)).toEqual(['package.json']);
    });

    it('finds the apps Lathe can open, with their folders', () => {
        const apps = findImportableApps([
            { path: 'package.json', text: JSON.stringify({ name: 'root', workspaces: ['apps/*'] }) },
            { path: 'apps/web/package.json', text: pkg({ next: '15', react: '19' }, { tailwindcss: '4' }) },
            { path: 'apps/mobile/package.json', text: pkg({ expo: '53', react: '19' }) },
            { path: 'packages/ui/package.json', text: pkg({ react: '19' }) },
        ]);
        expect(apps).toEqual([
            { path: 'apps/web', kind: 'nextjs', hasTailwind: true },
            { path: 'apps/mobile', kind: 'expo', hasTailwind: false },
        ]);
    });

    it('accepts only plain folders', () => {
        expect(isAppFolder('')).toBe(true);
        expect(isAppFolder('apps/web')).toBe(true);
        expect(isAppFolder('../etc')).toBe(false);
        expect(isAppFolder('apps/.hidden')).toBe(false);
        expect(isAppFolder('apps/web; rm -rf ~')).toBe(false);
        expect(isAppFolder('a/b/c/d')).toBe(false);
        expect(isAppFolder('apps/node_modules')).toBe(false);
    });
});
