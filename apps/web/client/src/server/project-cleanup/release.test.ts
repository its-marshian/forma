import { describe, expect, it } from 'bun:test';
import { releaseProjectResources, type ReleaseDeps } from './release';

function makeDeps(fail: { unpublish?: string[]; sandbox?: string[] } = {}) {
    const calls = { unpublish: [] as string[][], deleteSandbox: [] as string[], log: [] as string[] };
    const deps: ReleaseDeps = {
        unpublish: async (urls) => {
            calls.unpublish.push(urls);
            if (urls.some((url) => fail.unpublish?.includes(url))) throw new Error('host down');
        },
        deleteSandbox: async (id) => {
            calls.deleteSandbox.push(id);
            if (fail.sandbox?.includes(id)) throw new Error('not found');
        },
        log: (message) => calls.log.push(message),
    };
    return { deps, calls };
}

describe('releaseProjectResources', () => {
    it('unpublishes every live address and deletes every sandbox', async () => {
        const { deps, calls } = makeDeps();
        const result = await releaseProjectResources(
            [
                { projectId: 'p1', sandboxIds: ['s1', 's2'], liveUrls: ['a.lathe.site', 'shop.com'] },
                { projectId: 'p2', sandboxIds: ['s3'], liveUrls: [] },
            ],
            deps,
        );
        expect(calls.unpublish).toEqual([['a.lathe.site', 'shop.com']]);
        expect(calls.deleteSandbox).toEqual(['s1', 's2', 's3']);
        expect(result.failures).toEqual([]);
    });

    it('skips sandboxes another project still uses and de-duplicates the rest', async () => {
        const { deps, calls } = makeDeps();
        await releaseProjectResources(
            [
                { projectId: 'p1', sandboxIds: ['s1', 'shared'], liveUrls: [] },
                { projectId: 'p2', sandboxIds: ['s1', ''], liveUrls: [] },
            ],
            deps,
            new Set(['shared']),
        );
        expect(calls.deleteSandbox).toEqual(['s1']);
    });

    it('keeps going after a failure and reports it', async () => {
        const { deps, calls } = makeDeps({ unpublish: ['down.lathe.site'], sandbox: ['s1'] });
        const result = await releaseProjectResources(
            [
                { projectId: 'p1', sandboxIds: ['s1'], liveUrls: ['down.lathe.site'] },
                { projectId: 'p2', sandboxIds: ['s2'], liveUrls: ['up.lathe.site'] },
            ],
            deps,
        );
        expect(result.unpublished).toEqual(['up.lathe.site']);
        expect(result.deletedSandboxes).toEqual(['s2']);
        expect(result.failures).toHaveLength(2);
        expect(calls.log).toHaveLength(2);
    });
});
