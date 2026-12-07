import type { Daytona as DaytonaClient } from '@daytona/sdk';
import type { CreateProjectInput, CreateProjectOutput, PauseProjectInput, PauseProjectOutput, StopProjectInput, StopProjectOutput } from '../../types';
import { LatheAgentProvider, type LatheAgentProviderOptions, type LatheAgentSession } from '../lathe-agent';

/**
 * Server-side Daytona integration. Everything static here needs DAYTONA_API_KEY and must only
 * run on the Lathe server. Instances are LatheAgentProviders: the browser only ever talks to the
 * agent inside the sandbox, using the session returned by `DaytonaProvider.getSession`.
 */

export const LATHE_AGENT_PORT = 8080;
export const LATHE_PREVIEW_PORT = 3000;
/** Name of the default template snapshot built by `apps/web/server/scripts/build-daytona-snapshot.ts`. */
export const DAYTONA_NEXTJS_SNAPSHOT = 'lathe-nextjs-v2';

const LATHE_DIR = '.lathe';
const WORKSPACE = 'app';
const AGENT_LOG = `${LATHE_DIR}/agent.log`;

type DaytonaV0 = DaytonaClient['v0'];
type Sandbox = Awaited<ReturnType<DaytonaV0['get']>>;

let client: DaytonaClient | null = null;

async function daytona(): Promise<DaytonaV0> {
    if (typeof window !== 'undefined') {
        throw new Error('DaytonaProvider static methods are server-only');
    }
    if (!client) {
        // Imported lazily so the SDK never ends up in a browser bundle. Reads DAYTONA_API_KEY.
        const { Daytona } = await import('@daytona/sdk');
        client = new Daytona();
    }
    return client.v0;
}

function randomToken(): string {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Shell-quote a value for bash. */
function q(value: string): string {
    return `'${value.replace(/'/g, `'\\''`)}'`;
}

async function homeDir(sandbox: Sandbox): Promise<string> {
    return (await sandbox.getUserHomeDir()) ?? '/home/daytona';
}

async function exec(sandbox: Sandbox, command: string, timeoutSec = 120): Promise<string> {
    const res = await sandbox.process.executeCommand(command, undefined, undefined, timeoutSec);
    if (res.exitCode !== 0) {
        throw new Error(`Sandbox command failed (exit ${res.exitCode}): ${command}\n${res.result}`);
    }
    return res.result;
}

async function ensureStarted(sandbox: Sandbox): Promise<void> {
    if (String(sandbox.state) !== 'started') {
        await sandbox.start(120);
    }
}

/** Stop the agent and wait until it (and the dev server it runs) has exited. */
const STOP_AGENT = [
    `pkill -f ${LATHE_DIR}/agent.js || true`,
    `for i in $(seq 1 60); do pgrep -f ${LATHE_DIR}/agent.js >/dev/null || break; sleep 0.25; done`,
    `pkill -9 -f ${LATHE_DIR}/agent.js || true`,
    // the agent kills its process groups on SIGTERM; make sure nothing is left writing to the workspace
    `pkill -9 -f "next dev" || true`,
    'sleep 0.5',
].join('; ');

/** Write a fresh agent token and (re)start the agent so it picks it up. */
async function rotateToken(sandbox: Sandbox): Promise<void> {
    const home = await homeDir(sandbox);
    await exec(sandbox, `mkdir -p ${home}/${LATHE_DIR}`);
    await sandbox.fs.uploadFile(Buffer.from(randomToken()), `${home}/${LATHE_DIR}/token`);
    await exec(sandbox, `chmod 600 ${home}/${LATHE_DIR}/token; ${STOP_AGENT}`);
}

async function readToken(sandbox: Sandbox): Promise<string> {
    const home = await homeDir(sandbox);
    const data = await sandbox.fs.downloadFile(`${home}/${LATHE_DIR}/token`);
    return data.toString().trim();
}

/** Start the agent if it isn't running, then wait until it answers. */
async function ensureAgent(sandbox: Sandbox): Promise<void> {
    const home = await homeDir(sandbox);
    await exec(
        sandbox,
        `pgrep -f ${LATHE_DIR}/agent.js >/dev/null || (nohup bash ${home}/${LATHE_DIR}/start.sh > ${home}/${AGENT_LOG} 2>&1 &)`,
    );
    for (let attempt = 0; attempt < 40; attempt++) {
        const res = await sandbox.process.executeCommand(
            `curl -sf http://127.0.0.1:${LATHE_AGENT_PORT}/ >/dev/null && echo up || echo down`,
        );
        if (res.result.trim() === 'up') {
            return;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const log = await sandbox.process.executeCommand(`tail -n 40 ${home}/${AGENT_LOG}`);
    throw new Error(`Lathe agent did not start in sandbox ${sandbox.id}:\n${log.result}`);
}

async function wsUrl(sandbox: Sandbox): Promise<string> {
    const { url } = await sandbox.getPreviewLink(LATHE_AGENT_PORT);
    return `${url.replace(/^http/, 'ws').replace(/\/$/, '')}/trpc`;
}

export interface DaytonaProviderOptions extends LatheAgentProviderOptions {}

export class DaytonaProvider extends LatheAgentProvider {
    constructor(options: DaytonaProviderOptions) {
        super(options);
    }

    /** Create a sandbox from a template snapshot (`input.id`) and start its agent. */
    static async createProject(input: CreateProjectInput): Promise<CreateProjectOutput> {
        const api = await daytona();
        const sandbox = await api.create(
            {
                snapshot: input.id || DAYTONA_NEXTJS_SNAPSHOT,
                public: true, // preview URLs work in iframes; the agent is still token-protected
                labels: { app: 'lathe', ...(input.title ? { title: input.title.slice(0, 63) } : {}) },
                autoStopInterval: 15,
                autoArchiveInterval: 60 * 24 * 7,
            },
            { timeout: 180 },
        );
        await rotateToken(sandbox);
        if (input.source === 'blank') {
            // Empty workspace for local imports: the files are uploaded right after.
            const home = await homeDir(sandbox);
            await exec(sandbox, `${STOP_AGENT}; rm -rf ${home}/${WORKSPACE} && mkdir -p ${home}/${WORKSPACE}`);
        }
        await ensureAgent(sandbox);
        return { id: sandbox.id };
    }

    /** Create a sandbox and replace its starter app with a git repository. */
    static async createProjectFromGit(input: { repoUrl: string; branch: string }): Promise<CreateProjectOutput> {
        const { id } = await DaytonaProvider.createProject({ source: 'git', id: DAYTONA_NEXTJS_SNAPSHOT });
        const api = await daytona();
        const sandbox = await api.get(id);
        try {
            const home = await homeDir(sandbox);
            const workspace = `${home}/${WORKSPACE}`;
            await exec(sandbox, `${STOP_AGENT}; rm -rf ${workspace}`);
            await sandbox.git.clone(input.repoUrl, workspace, input.branch);
            await ensureAgent(sandbox);
            return { id };
        } catch (error) {
            await sandbox.delete(60).catch(() => {});
            throw error;
        }
    }

    /**
     * Fork a project into a new sandbox with its own agent token.
     * Uses Daytona's copy-on-write fork where the sandbox class supports it; otherwise
     * copies the project files (without node_modules/.next) into a fresh template sandbox.
     */
    static async forkProject(sandboxId: string): Promise<CreateProjectOutput> {
        const api = await daytona();
        const source = await api.get(sandboxId);
        await ensureStarted(source);
        try {
            const fork = await source.fork(undefined, 180);
            await ensureStarted(fork);
            await rotateToken(fork);
            await ensureAgent(fork);
            return { id: fork.id };
        } catch (error) {
            const status = (error as { statusCode?: number }).statusCode;
            if (status !== 422) {
                throw error;
            }
        }
        return DaytonaProvider.copyProject(source);
    }

    private static async copyProject(source: Sandbox): Promise<CreateProjectOutput> {
        const home = await homeDir(source);
        const archive = `/tmp/lathe-fork-${Date.now()}.tgz`;
        await exec(
            source,
            `cd ${home} && tar czf ${archive} --exclude=${WORKSPACE}/node_modules --exclude=${WORKSPACE}/.next ${WORKSPACE}`,
            300,
        );
        const data = await source.fs.downloadFile(archive, 300);
        await exec(source, `rm -f ${archive}`);

        const { id } = await DaytonaProvider.createProject({ source: 'fork', id: source.snapshot || DAYTONA_NEXTJS_SNAPSHOT });
        const api = await daytona();
        const target = await api.get(id);
        try {
            const targetHome = await homeDir(target);
            await target.fs.uploadFile(data, archive, 300);
            await exec(
                target,
                `${STOP_AGENT}; rm -rf ${targetHome}/${WORKSPACE} && tar xzf ${archive} -C ${targetHome} && rm -f ${archive}`,
                300,
            );
            // node_modules were not copied; install now so the copy is immediately buildable.
            await exec(
                target,
                `cd ${targetHome}/${WORKSPACE} && if [ -f package.json ]; then PATH="${targetHome}/.bun/bin:$PATH" bun install; fi`,
                600,
            );
            await ensureAgent(target);
            return { id };
        } catch (error) {
            await target.delete(60).catch(() => {});
            throw error;
        }
    }

    /** Wake the sandbox if needed and return how the browser reaches its agent. */
    static async getSession(sandboxId: string): Promise<LatheAgentSession> {
        const api = await daytona();
        const sandbox = await api.get(sandboxId);
        await ensureStarted(sandbox);
        await ensureAgent(sandbox);
        return { url: await wsUrl(sandbox), token: await readToken(sandbox) };
    }

    static async getPreviewUrl(sandboxId: string, port = LATHE_PREVIEW_PORT): Promise<string> {
        const api = await daytona();
        const sandbox = await api.get(sandboxId);
        return (await sandbox.getPreviewLink(port)).url;
    }

    static async stopSandbox(sandboxId: string): Promise<void> {
        const api = await daytona();
        const sandbox = await api.get(sandboxId);
        if (String(sandbox.state) === 'started') {
            await sandbox.stop(60);
        }
    }

    static async deleteSandbox(sandboxId: string): Promise<void> {
        const api = await daytona();
        await (await api.get(sandboxId)).delete(60);
    }

    /**
     * One-off: build a template snapshot. Starts a sandbox from Daytona's default image,
     * installs Bun, the Lathe agent and a Next.js starter, then snapshots it.
     */
    static async buildTemplateSnapshot(options: {
        name: string;
        agentBundle: Uint8Array;
        log?: (line: string) => void;
    }): Promise<void> {
        const log = options.log ?? (() => {});
        const api = await daytona();
        log('Creating build sandbox…');
        const sandbox = await api.create(
            { language: 'typescript', labels: { app: 'lathe', purpose: 'snapshot-build' } },
            { timeout: 180 },
        );
        try {
            const home = await homeDir(sandbox);
            const lathe = `${home}/${LATHE_DIR}`;
            const tasks = JSON.stringify([
                { id: 'dev', name: 'Dev server', command: 'bun install && bun run dev -- -H 0.0.0.0 -p 3000' },
            ]);
            const startScript = [
                '#!/bin/bash',
                `export PATH="${home}/.bun/bin:$PATH"`,
                `export LATHE_AGENT_TOKEN="$(cat ${lathe}/token)"`,
                `export LATHE_WORKSPACE_DIR=${q(`${home}/${WORKSPACE}`)}`,
                `export LATHE_AGENT_PORT=${LATHE_AGENT_PORT}`,
                `export LATHE_AGENT_TASKS=${q(tasks)}`,
                'export NODE_ENV=production',
                `exec bun ${lathe}/agent.js`,
                '',
            ].join('\n');

            log('Installing Bun…');
            await exec(sandbox, 'command -v curl >/dev/null && command -v pgrep >/dev/null && command -v git >/dev/null');
            await exec(sandbox, 'curl -fsSL https://bun.sh/install | bash', 300);

            log('Uploading agent…');
            await exec(sandbox, `mkdir -p ${lathe}`);
            await sandbox.fs.uploadFile(Buffer.from(options.agentBundle), `${lathe}/agent.js`);
            await sandbox.fs.uploadFile(Buffer.from(startScript), `${lathe}/start.sh`);

            log('Creating Next.js starter (this takes a few minutes)…');
            await exec(
                sandbox,
                `cd ${home} && PATH="${home}/.bun/bin:$PATH" bunx create-next-app@16 ${WORKSPACE} --ts --tailwind --app --eslint --src-dir --use-bun --yes --disable-git`,
                900,
            );
            await exec(sandbox, `cd ${home}/${WORKSPACE} && git init -q && git add -A && git -c user.email=bot@lathe -c user.name=Lathe commit -qm "Initial commit"`);

            log('Smoke-testing the agent…');
            await rotateToken(sandbox);
            await ensureAgent(sandbox);
            await exec(sandbox, `${STOP_AGENT}; rm -f ${lathe}/token ${home}/${AGENT_LOG}`);

            log(`Snapshotting as "${options.name}"…`);
            await sandbox.createSnapshot(options.name, 900);
            log('Done.');
        } finally {
            await sandbox.delete(60).catch((error: unknown) => log(`Could not delete build sandbox ${sandbox.id}: ${String(error)}`));
        }
    }

    async pauseProject(_input: PauseProjectInput): Promise<PauseProjectOutput> {
        if (this.options.sandboxId) {
            await DaytonaProvider.stopSandbox(this.options.sandboxId);
        }
        return {};
    }

    async stopProject(_input: StopProjectInput): Promise<StopProjectOutput> {
        if (this.options.sandboxId) {
            await DaytonaProvider.stopSandbox(this.options.sandboxId);
        }
        return {};
    }
}
