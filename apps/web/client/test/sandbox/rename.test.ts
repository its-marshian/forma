import { describe, expect, it } from 'bun:test';
import { detectRename } from '../../src/services/sync-engine/rename';

const sandbox = (...files: string[]) => async (path: string) => files.includes(path);

describe('detectRename', () => {
    it('does not treat two files saved together as a rename', async () => {
        // The bug: layout.tsx and page.tsx written at once came as one two-path change, and the
        // layout was moved onto the page.
        const event = { type: 'change', paths: ['src/app/layout.tsx', 'src/app/page.tsx'] };
        expect(await detectRename(event, sandbox('src/app/layout.tsx', 'src/app/page.tsx'))).toBeNull();
    });

    it('recognises a real rename: the old file is gone and the new one exists', async () => {
        const event = { type: 'change', paths: ['src/old.tsx', 'src/new.tsx'] };
        expect(await detectRename(event, sandbox('src/new.tsx'))).toEqual({ from: 'src/old.tsx', to: 'src/new.tsx' });
    });

    it('ignores other shapes', async () => {
        const all = sandbox('a.tsx', 'b.tsx');
        expect(await detectRename({ type: 'add', paths: ['a.tsx', 'b.tsx'] }, all)).toBeNull();
        expect(await detectRename({ type: 'change', paths: ['a.tsx'] }, all)).toBeNull();
        expect(await detectRename({ type: 'change', paths: ['a.tsx', 'b.tsx', 'c.tsx'] }, all)).toBeNull();
        expect(await detectRename({ type: 'change', paths: ['gone.tsx', 'also-gone.tsx'] }, all)).toBeNull();
    });
});
