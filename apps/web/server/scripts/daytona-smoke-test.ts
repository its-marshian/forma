/**
 * End-to-end check against real Daytona: create a project from the template snapshot,
 * connect through the agent like the browser does, edit a file, check the preview, delete it.
 *
 *   bun --env-file=../client/.env scripts/daytona-smoke-test.ts [snapshot-name]
 */
import { DAYTONA_NEXTJS_SNAPSHOT, DaytonaProvider } from '@onlook/code-provider/src/providers/daytona';

const snapshot = process.argv[2] ?? DAYTONA_NEXTJS_SNAPSHOT;
const t0 = Date.now();
const step = (msg: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${msg}`);

step(`Creating project from ${snapshot}…`);
const { id } = await DaytonaProvider.createProject({ source: 'template', id: snapshot, title: 'smoke-test' });
step(`Sandbox ${id}`);
let ok = false;
try {
    const provider = new DaytonaProvider({ sandboxId: id, getSession: (sandboxId) => DaytonaProvider.getSession(sandboxId) });
    await provider.initialize({});
    step('Connected to agent');

    const files = await provider.listFiles({ args: { path: 'src/app' } });
    step(`src/app: ${files.files.map((f) => f.name).join(', ')}`);

    await provider.writeFile({ args: { path: 'src/app/lathe.txt', content: 'hello from lathe' } });
    const { file } = await provider.readFile({ args: { path: 'src/app/lathe.txt' } });
    if (file.content !== 'hello from lathe') throw new Error('read-back mismatch');
    step('Wrote and read a file');

    const { output } = await provider.runCommand({ args: { command: 'node -v && bun -v' } });
    step(`Runtime: ${output.trim().replace(/\n/g, ' / ')}`);

    const { task } = await provider.getTask({ args: { id: 'dev' } });
    await task.open();
    const previewUrl = await DaytonaProvider.getPreviewUrl(id);
    let status = 0;
    for (let i = 0; i < 60 && status !== 200; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        status = await fetch(previewUrl).then((r) => r.status).catch(() => 0);
    }
    step(`Preview ${previewUrl} -> HTTP ${status}`);
    if (status !== 200) throw new Error('dev server preview not reachable');

    const { terminal } = await provider.createTerminal({});
    let termOut = '';
    terminal.onOutput((data) => {
        termOut += data;
    });
    await terminal.open();
    await terminal.run('echo lathe-terminal-$((40+2))');
    for (let i = 0; i < 50 && !termOut.includes('lathe-terminal-42'); i++) {
        await new Promise((r) => setTimeout(r, 200));
    }
    if (!termOut.includes('lathe-terminal-42')) throw new Error(`terminal did not respond: ${termOut.slice(-300)}`);
    await terminal.kill();
    step('Interactive terminal works');

    const { url: downloadUrl } = await provider.downloadFiles({ args: { path: './' } });
    const zip = Buffer.from(await (await fetch(downloadUrl!)).arrayBuffer());
    if (zip.readUInt32LE(0) !== 0x04034b50 || !zip.includes(Buffer.from('src/app/lathe.txt'))) {
        throw new Error('Workspace download is not a zip of the project');
    }
    step(`Downloaded workspace zip (${(zip.length / 1024).toFixed(0)} KB)`);

    await provider.destroy();

    step('Forking…');
    const fork = await DaytonaProvider.forkProject(id);
    try {
        const forked = new DaytonaProvider({ sandboxId: fork.id, getSession: (sandboxId) => DaytonaProvider.getSession(sandboxId) });
        await forked.initialize({});
        const copy = await forked.readFile({ args: { path: 'src/app/lathe.txt' } });
        if (copy.file.content !== 'hello from lathe') throw new Error('fork is missing the edited file');
        const parentToken = (await DaytonaProvider.getSession(id)).token;
        const forkToken = (await DaytonaProvider.getSession(fork.id)).token;
        if (parentToken === forkToken) throw new Error('fork shares the parent agent token');
        await forked.destroy();
        step(`Fork ${fork.id} has the edit and its own token`);
    } finally {
        await DaytonaProvider.deleteSandbox(fork.id).catch((e: unknown) => console.error('fork delete failed', e));
    }
    ok = true;
} catch (error) {
    console.error(error instanceof Error ? `${error.name}: ${error.message}` : error);
} finally {
    step('Deleting sandbox…');
    await DaytonaProvider.deleteSandbox(id).catch((e: unknown) => console.error('delete failed', e));
    step(ok ? 'SMOKE TEST PASSED' : 'SMOKE TEST FAILED');
    process.exit(ok ? 0 : 1);
}
