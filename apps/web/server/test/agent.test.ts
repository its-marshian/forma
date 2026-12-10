import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { LatheAgentProvider, type WatchEvent } from '@onlook/code-provider';
import { createTRPCClient, createWSClient, wsLink } from '@trpc/client';
import superjson from 'superjson';
import { loadAgentConfig } from '../src/agent/config';
import { resolveInWorkspace } from '../src/agent/paths';
import type { AppRouter } from '../src/router';
import { createServer } from '../src/server';

const TOKEN = 'test-token-0123456789abcdef0123456789abcdef';
let workspace: string;
let agent: ReturnType<typeof createServer>;
let url: string;
let provider: LatheAgentProvider;

const waitFor = async (check: () => boolean, timeoutMs = 5_000) => {
    const start = Date.now();
    while (!check()) {
        if (Date.now() - start > timeoutMs) {
            throw new Error('Timed out waiting for condition');
        }
        await new Promise((resolve) => setTimeout(resolve, 25));
    }
};

beforeAll(async () => {
    workspace = await mkdtemp(path.join(tmpdir(), 'lathe-agent-'));
    const config = loadAgentConfig({
        LATHE_AGENT_TOKEN: TOKEN,
        LATHE_WORKSPACE_DIR: workspace,
        LATHE_AGENT_PORT: '0',
        LATHE_AGENT_TASKS: JSON.stringify([{ id: 'dev', name: 'Dev', command: 'echo dev-started' }]),
        NODE_ENV: 'production',
    });
    agent = createServer(config);
    await agent.start();
    const { port } = agent.server.server.address() as AddressInfo;
    url = `ws://127.0.0.1:${port}/trpc`;
    provider = new LatheAgentProvider({
        sandboxId: 'test',
        getSession: async () => ({ url, token: TOKEN }),
    });
    await provider.initialize({});
});

afterAll(async () => {
    await provider?.destroy();
    await agent?.stop();
    await rm(workspace, { recursive: true, force: true });
});

describe('paths', () => {
    test('keeps paths inside the workspace', () => {
        expect(resolveInWorkspace('/ws', 'src/a.ts')).toBe(path.resolve('/ws/src/a.ts'));
        expect(resolveInWorkspace('/ws', '/src/a.ts')).toBe(path.resolve('/ws/src/a.ts'));
        expect(() => resolveInWorkspace('/ws', '../etc/passwd')).toThrow();
        expect(() => resolveInWorkspace('/ws', 'src/../../etc/passwd')).toThrow();
    });
});

describe('config', () => {
    test('refuses to start without a strong token', () => {
        expect(() => loadAgentConfig({})).toThrow();
        expect(() => loadAgentConfig({ LATHE_AGENT_TOKEN: 'short' })).toThrow();
    });
});

describe('auth', () => {
    test('rejects a wrong token', async () => {
        const wsClient = createWSClient({ url, connectionParams: { token: 'wrong' } });
        const client = createTRPCClient<AppRouter>({ links: [wsLink({ client: wsClient, transformer: superjson })] });
        await expect(client.system.ping.query()).rejects.toThrow(/token/i);
        await expect(client.fs.listFiles.query({ path: '.' })).rejects.toThrow(/token/i);
        await wsClient.close();
    });
});

describe('files', () => {
    test('write, read, stat, list, rename, copy, delete', async () => {
        expect((await provider.writeFile({ args: { path: 'src/page.tsx', content: 'export default 1;' } })).success).toBe(true);
        const { file } = await provider.readFile({ args: { path: 'src/page.tsx' } });
        expect(file.type).toBe('text');
        expect(file.content).toBe('export default 1;');

        expect((await provider.statFile({ args: { path: 'src' } })).type).toBe('directory');
        const listed = await provider.listFiles({ args: { path: 'src' } });
        expect(listed.files.map((f) => f.name)).toEqual(['page.tsx']);

        await provider.renameFile({ args: { oldPath: 'src/page.tsx', newPath: 'src/home.tsx' } });
        await provider.copyFiles({ args: { sourcePath: 'src', targetPath: 'copy', recursive: true } });
        expect((await provider.readFile({ args: { path: 'copy/home.tsx' } })).file.content).toBe('export default 1;');

        await provider.deleteFiles({ args: { path: 'copy', recursive: true } });
        await expect(provider.statFile({ args: { path: 'copy' } })).rejects.toThrow();
    });

    test('round-trips binary files', async () => {
        const bytes = new Uint8Array([0, 1, 2, 250, 255]);
        await provider.writeFile({ args: { path: 'logo.png', content: bytes } });
        const { file } = await provider.readFile({ args: { path: 'logo.png' } });
        expect(file.type).toBe('binary');
        expect(Array.from(file.content as Uint8Array)).toEqual(Array.from(bytes));
    });

    test('blocks paths outside the workspace', async () => {
        await expect(provider.readFile({ args: { path: '../../etc/passwd' } })).rejects.toThrow(/outside/);
        await expect(provider.deleteFiles({ args: { path: '.', recursive: true } })).rejects.toThrow();
    });

    test('watches for changes', async () => {
        const events: WatchEvent[] = [];
        const { watcher } = await provider.watchFiles({
            args: { path: '.', recursive: true },
            onFileChange: async (event) => {
                events.push(event);
            },
        });
        await new Promise((resolve) => setTimeout(resolve, 200));
        await writeFile(path.join(workspace, 'watched.txt'), 'hi');
        await waitFor(() => events.some((e) => e.paths.includes('watched.txt')));
        await watcher.stop();
    });
});

describe('processes', () => {
    test('runs a command', async () => {
        const { output } = await provider.runCommand({ args: { command: 'echo hello-agent' } });
        expect(output).toContain('hello-agent');
    });

    test('streams a background command', async () => {
        const { command } = await provider.runBackgroundCommand({ args: { command: 'echo bg-output' } });
        let seen = '';
        command.onOutput((data) => {
            seen += data;
        });
        seen += await command.open();
        await waitFor(() => seen.includes('bg-output'));
        await command.kill();
    });

    test('exposes configured tasks', async () => {
        const { task } = await provider.getTask({ args: { id: 'dev' } });
        expect(task.command).toBe('echo dev-started');
        let seen = await task.open();
        task.onOutput((data) => {
            seen += data;
        });
        await waitFor(() => seen.includes('dev-started'));
        await expect(provider.getTask({ args: { id: 'missing' } })).rejects.toThrow();
    });

    test('ping', async () => {
        expect(await provider.ping()).toBe(true);
    });
});

describe('download', () => {
    test('zips the workspace once per link, without node_modules', async () => {
        await mkdir(path.join(workspace, 'src'), { recursive: true });
        await mkdir(path.join(workspace, 'node_modules', 'pkg'), { recursive: true });
        await writeFile(path.join(workspace, 'src', 'zipped.ts'), 'export const zipped = true;\n'.repeat(50));
        await writeFile(path.join(workspace, 'node_modules', 'pkg', 'index.js'), 'skip me');
        await mkdir(path.join(workspace, 'public'), { recursive: true });
        await writeFile(path.join(workspace, 'public', 'onlook-preload-script.js'), 'editor only');

        const { url: downloadUrl } = await provider.downloadFiles({ args: { path: './' } });
        expect(downloadUrl).toStartWith('http://127.0.0.1:');

        const response = await fetch(downloadUrl!);
        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('application/zip');
        const zip = Buffer.from(await response.arrayBuffer());
        expect(zip.readUInt32LE(0)).toBe(0x04034b50);
        expect(zip.includes(Buffer.from('src/zipped.ts'))).toBe(true);
        expect(zip.includes(Buffer.from('node_modules'))).toBe(false);
        expect(zip.includes(Buffer.from('onlook-preload-script.js'))).toBe(false);

        expect((await fetch(downloadUrl!)).status).toBe(404);
    });
});
