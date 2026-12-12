import { describe, expect, it } from 'bun:test';
import type { Provider } from '@onlook/code-provider';
import type { CodeFileSystem } from '@onlook/file-system';
import { CodeProviderSync } from '../../src/services/sync-engine/sync-engine';

const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
type WatchEvent = { type: 'add' | 'change' | 'remove'; paths: string[] };

/** A sandbox: files in a map, a watcher the test fires by hand, and switches to make calls fail. */
function fakeSandbox(files: Record<string, string>) {
    const store = new Map(Object.entries(files));
    const failRead = new Set<string>();
    const failList = new Set<string>();
    let onFileChange: ((event: WatchEvent) => Promise<void>) | null = null;
    const children = (dir: string) => {
        const prefix = dir === './' ? '' : `${dir}/`;
        const names = new Map<string, 'file' | 'directory'>();
        for (const path of store.keys()) {
            if (!path.startsWith(prefix)) continue;
            const [name, ...rest] = path.slice(prefix.length).split('/');
            if (name) names.set(name, rest.length ? 'directory' : 'file');
        }
        return [...names].map(([name, type]) => ({ name, type }));
    };
    const provider = {
        listFiles: async ({ args }: { args: { path: string } }) => {
            if (failList.has(args.path)) throw new Error('list failed');
            return { files: children(args.path) };
        },
        readFile: async ({ args }: { args: { path: string } }) => {
            if (failRead.delete(args.path) || !store.has(args.path)) throw new Error('read failed');
            return { file: { type: 'text', path: args.path, content: store.get(args.path)! } };
        },
        writeFile: async ({ args }: { args: { path: string; content: string } }) => {
            store.set(args.path, args.content);
            return { success: true };
        },
        deleteFiles: async ({ args }: { args: { path: string } }) => {
            for (const path of [...store.keys()]) {
                if (path === args.path || path.startsWith(`${args.path}/`)) store.delete(path);
            }
            return {};
        },
        statFile: async ({ args }: { args: { path: string } }) => {
            if (store.has(args.path)) return { type: 'file' };
            if ([...store.keys()].some((path) => path.startsWith(`${args.path}/`))) return { type: 'directory' };
            throw new Error('missing');
        },
        watchFiles: async (input: { onFileChange: (event: WatchEvent) => Promise<void> }) => {
            onFileChange = input.onFileChange;
            return { watcher: { stop: async () => undefined } };
        },
        createDirectory: async () => ({}),
        renameFile: async () => ({}),
    };
    return {
        store,
        failRead,
        failList,
        provider: provider as unknown as Provider,
        fire: (event: WatchEvent) => onFileChange!(event),
    };
}

/** The editor's local copy: writes of code files gain an id (like data-oid), and the watcher fires shortly after. */
function fakeLocal(files: Record<string, string>) {
    const store = new Map(Object.entries(files));
    let listener: ((event: { type: 'create' | 'update' | 'delete'; path: string }) => void) | null = null;
    let afterWrite: ((path: string) => void) | null = null;
    const notify = (type: 'create' | 'update' | 'delete', path: string) =>
        setTimeout(() => listener?.({ type, path }), 5);
    const fs = {
        rootPath: '/project/branch',
        listFiles: async () => [...store.keys()],
        listAll: async () => [...store.keys()].map((path) => ({ path: `/${path}`, type: 'file' as const })),
        readFile: async (path: string) => {
            const value = store.get(path.replace(/^\//, ''));
            if (value === undefined) throw new Error('ENOENT');
            return value;
        },
        writeFile: async (path: string, content: string) => {
            const key = path.replace(/^\//, '');
            const existed = store.has(key);
            store.set(key, /\.tsx?$/.test(key) && !content.includes('/*oid*/') ? `${content}/*oid*/` : content);
            notify(existed ? 'update' : 'create', key);
            afterWrite?.(key);
        },
        deleteFile: async (path: string) => {
            const key = path.replace(/^\//, '');
            store.delete(key);
            notify('delete', key);
        },
        deleteDirectory: async () => undefined,
        createDirectory: async () => undefined,
        exists: async (path: string) => store.has(path.replace(/^\//, '')),
        getInfo: async () => ({ isDirectory: false }),
        moveFile: async () => undefined,
        watchDirectory: (_path: string, callback: typeof listener) => {
            listener = callback;
            return () => (listener = null);
        },
    };
    return {
        store,
        fs: fs as unknown as CodeFileSystem,
        onWrite: (hook: (path: string) => void) => (afterWrite = hook),
    };
}

let sandboxCount = 0;
async function startSync(sandbox: ReturnType<typeof fakeSandbox>, local: ReturnType<typeof fakeLocal>) {
    const sync = CodeProviderSync.getInstance(sandbox.provider, local.fs, `sandbox-${++sandboxCount}`);
    await sync.start();
    await wait();
    return sync;
}

describe('sync engine: no lost work', () => {
    it('pushes the ids added to pulled files', async () => {
        const sandbox = fakeSandbox({ 'src/a.tsx': 'A' });
        const local = fakeLocal({});
        const sync = await startSync(sandbox, local);
        expect(sandbox.store.get('src/a.tsx')).toBe('A/*oid*/');
        sync.release();
    });

    it("doesn't push an old local copy when reading the sandbox file failed", async () => {
        const sandbox = fakeSandbox({ 'src/page.tsx': 'NEW' });
        sandbox.failRead.add('src/page.tsx');
        const local = fakeLocal({ 'src/page.tsx': 'OLD/*oid*/' });
        const sync = await startSync(sandbox, local);
        expect(sandbox.store.get('src/page.tsx')).toBe('NEW');
        sync.release();
    });

    it('keeps local files when a sandbox folder fails to list', async () => {
        const sandbox = fakeSandbox({ 'src/a.tsx': 'A/*oid*/' });
        sandbox.failList.add('src');
        const local = fakeLocal({ 'src/a.tsx': 'A/*oid*/' });
        const sync = await startSync(sandbox, local);
        expect(local.store.has('src/a.tsx')).toBe(true);
        sync.release();
    });

    it('mirrors empty files instead of keeping a stale copy', async () => {
        const sandbox = fakeSandbox({ 'notes.md': '' });
        const local = fakeLocal({ 'notes.md': 'stale' });
        const sync = await startSync(sandbox, local);
        expect(local.store.get('notes.md')).toBe('');
        expect(sandbox.store.get('notes.md')).toBe('');
        sync.release();
    });

    it("doesn't delete a file the sandbox recreated (delete, then new file, as git checkout does)", async () => {
        const sandbox = fakeSandbox({ 'src/a.tsx': 'A/*oid*/' });
        const local = fakeLocal({});
        const sync = await startSync(sandbox, local);

        sandbox.store.delete('src/a.tsx');
        await sandbox.fire({ type: 'remove', paths: ['src/a.tsx'] });
        sandbox.store.set('src/a.tsx', 'B/*oid*/'); // recreated before the local delete is noticed
        await wait();

        expect(sandbox.store.get('src/a.tsx')).toBe('B/*oid*/');
        sync.release();
    });

    it("doesn't overwrite a newer sandbox change with the older one's local copy", async () => {
        const sandbox = fakeSandbox({ 'src/a.tsx': 'A/*oid*/' });
        const local = fakeLocal({});
        const sync = await startSync(sandbox, local);

        sandbox.store.set('src/a.tsx', 'V1');
        // The sandbox moves on to V2 right after the editor copied V1 (e.g. a git pull in progress).
        local.onWrite((path) => {
            if (path === 'src/a.tsx') sandbox.store.set('src/a.tsx', 'V2');
        });
        await sandbox.fire({ type: 'change', paths: ['src/a.tsx'] });
        await wait();

        expect(sandbox.store.get('src/a.tsx')).toBe('V2');
        sync.release();
    });

    it('still sends real local edits to the sandbox', async () => {
        const sandbox = fakeSandbox({ 'src/a.tsx': 'A/*oid*/' });
        const local = fakeLocal({});
        const sync = await startSync(sandbox, local);

        await local.fs.writeFile('src/a.tsx', 'EDITED/*oid*/');
        await wait();
        expect(sandbox.store.get('src/a.tsx')).toBe('EDITED/*oid*/');

        await local.fs.deleteFile('src/a.tsx');
        await wait();
        expect(sandbox.store.has('src/a.tsx')).toBe(false);
        sync.release();
    });
});
