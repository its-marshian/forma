import { describe, expect, it } from 'bun:test';
import { detectProject } from '../../src/utils/git/detect-project';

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
