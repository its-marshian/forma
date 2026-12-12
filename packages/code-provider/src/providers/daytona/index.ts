import type { Daytona as DaytonaClient } from '@daytona/sdk';
import type { CreateProjectInput, CreateProjectOutput, PauseProjectInput, PauseProjectOutput, StopProjectInput, StopProjectOutput } from '../../types';
import { LatheAgentProvider, type LatheAgentProviderOptions, type LatheAgentSession } from '../lathe-agent';
import { applyExpoIdentity } from './expo-identity';
import { EXPO_STARTER_FILES, EXPO_STARTER_REMOVE } from './expo-starter';

/**
 * Server-side Daytona integration. Everything static here needs DAYTONA_API_KEY and must only
 * run on the Lathe server. Instances are LatheAgentProviders: the browser only ever talks to the
 * agent inside the sandbox, using the session returned by `DaytonaProvider.getSession`.
 */

export const LATHE_AGENT_PORT = 8080;
export const LATHE_PREVIEW_PORT = 3000;
/** Name of the default template snapshot built by `apps/web/server/scripts/build-daytona-snapshot.ts`. */
export const DAYTONA_NEXTJS_SNAPSHOT = 'lathe-nextjs-v3';
/** Template snapshot for mobile apps (Expo + Expo Router + NativeWind), served by Metro on 8081. */
export const DAYTONA_EXPO_SNAPSHOT = 'lathe-expo-v3';
export const EXPO_PREVIEW_PORT = 8081;

const LATHE_DIR = '.lathe';
const WORKSPACE = 'app';
/**
 * Where a monorepo is cloned when the app is in one of its folders. The workspace is then a link
 * to that folder, so the agent, the dev server and the editor all work in the app as usual.
 */
const REPO_DIR = 'repo';
/** A folder inside a repository: up to three plain names, none hidden or `..`. */
const APP_FOLDER = /^(?:[A-Za-z0-9_][A-Za-z0-9._-]*)(?:\/[A-Za-z0-9_][A-Za-z0-9._-]*){0,2}$/;
const AGENT_LOG = `${LATHE_DIR}/agent.log`;
const PREVIEW_ENV = `${LATHE_DIR}/preview.env`;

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
    `pkill -9 -f "expo start" || true`,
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

/**
 * Metro (mobile apps) must know the sandbox's own public address, or Expo Go gets bundle URLs it
 * can't reach. Each sandbox (forks included) has its own, so it's written at start rather than
 * baked into the snapshot; the dev task of Expo snapshots reads it.
 */
async function writePreviewEnv(sandbox: Sandbox, home: string): Promise<void> {
    const { url } = await sandbox.getPreviewLink(EXPO_PREVIEW_PORT);
    const env = `export EXPO_PACKAGER_PROXY_URL=${q(url.replace(/\/$/, ''))}\n`;
    await sandbox.fs.uploadFile(Buffer.from(env), `${home}/${PREVIEW_ENV}`);
}

/** Start the agent if it isn't running, then wait until it answers. */
async function ensureAgent(sandbox: Sandbox): Promise<void> {
    const home = await homeDir(sandbox);
    const running = (await sandbox.process.executeCommand(`pgrep -f ${LATHE_DIR}/agent.js >/dev/null && echo yes || echo no`)).result.trim() === 'yes';
    if (!running) await writePreviewEnv(sandbox, home);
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

/** create-expo-app's default template (Expo Router + TypeScript), NativeWind, and a blank screen. */
async function createExpoStarter(sandbox: Sandbox, home: string, log: (line: string) => void): Promise<void> {
    const dir = `${home}/${WORKSPACE}`;
    log('Creating Expo starter (this takes a few minutes)…');
    await exec(sandbox, `cd ${home} && CI=1 npx --yes create-expo-app@latest ${WORKSPACE} --template default --yes`, 900);
    log('Adding NativeWind…');
    await exec(sandbox, `cd ${dir} && CI=1 npx expo install nativewind@^4.2.1 react-native-reanimated react-native-safe-area-context`, 900);
    await exec(sandbox, `cd ${dir} && npm install --no-audit --no-fund --save-dev tailwindcss@^3.4.17`, 900);
    await exec(sandbox, `cd ${dir} && rm -rf ${EXPO_STARTER_REMOVE.join(' ')} && rm -rf .git`);
    for (const [file, content] of Object.entries(EXPO_STARTER_FILES)) {
        await exec(sandbox, `mkdir -p ${q(`${dir}/${file.split('/').slice(0, -1).join('/') || '.'}`)}`);
        await sandbox.fs.uploadFile(Buffer.from(content), `${dir}/${file}`);
    }
    // The default template's reset script is gone with scripts/; drop its package.json entry too.
    await exec(sandbox, `cd ${dir} && npm pkg delete scripts.reset-project`);
    // Default name and store IDs; each new project gets its own (`nameExpoApp`).
    const appJson = applyExpoIdentity((await sandbox.fs.downloadFile(`${dir}/app.json`)).toString('utf8'), 'My app');
    if (!appJson) throw new Error('The Expo template has no readable app.json');
    await sandbox.fs.uploadFile(Buffer.from(appJson), `${dir}/app.json`);
    log('Type-checking the starter…');
    log(await exec(sandbox, `cd ${dir} && node_modules/.bin/tsc --noEmit && echo "types ok"`, 300));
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
    /**
     * A sandbox holding a clone of `repoUrl`. `snapshot` picks the runtime (Next.js or Expo);
     * `token` reads a private repository and is passed to git apart from the URL, so it is not
     * saved in the clone's remote.
     */
    static async createProjectFromGit(input: {
        repoUrl: string;
        branch: string;
        snapshot?: string;
        token?: string;
        /** Folder of the app inside the repository (monorepos); omitted or '' for the top. */
        appPath?: string;
    }): Promise<CreateProjectOutput> {
        const appPath = input.appPath ?? '';
        if (appPath && (!APP_FOLDER.test(appPath) || appPath.split('/').includes('node_modules'))) {
            throw new Error(`Unsupported app folder: ${appPath}`);
        }
        const { id } = await DaytonaProvider.createProject({ source: 'git', id: input.snapshot ?? DAYTONA_NEXTJS_SNAPSHOT });
        const api = await daytona();
        const sandbox = await api.get(id);
        try {
            const home = await homeDir(sandbox);
            const workspace = `${home}/${WORKSPACE}`;
            const repoDir = `${home}/${REPO_DIR}`;
            await exec(sandbox, `${STOP_AGENT}; rm -rf ${workspace} ${repoDir}`);
            await sandbox.git.clone(
                input.repoUrl,
                appPath ? repoDir : workspace,
                input.branch,
                undefined,
                input.token ? 'x-access-token' : undefined,
                input.token,
            );
            if (appPath) {
                const appDir = `${repoDir}/${appPath}`;
                await exec(sandbox, `test -f ${q(`${appDir}/package.json`)} && ln -s ${q(appDir)} ${workspace}`);
            }
            await ensureAgent(sandbox);
            return { id };
        } catch (error) {
            await sandbox.delete(60).catch(() => {});
            throw error;
        }
    }

    /**
     * Replace the sandbox's agent token, so sessions handed out before (e.g. to a member who was
     * just removed) stop working. Restarts the agent; open editors reconnect with a fresh session.
     */
    static async revokeSessions(sandboxId: string): Promise<void> {
        const api = await daytona();
        const sandbox = await api.get(sandboxId);
        await ensureStarted(sandbox);
        await rotateToken(sandbox);
    }

    /**
     * Name a new mobile app after its project in `app.json` (display name, slug, scheme, store
     * bundle IDs: `expo-identity.ts`). Returns false when the project has no Expo `app.json`.
     */
    static async nameExpoApp(sandboxId: string, projectName: string): Promise<boolean> {
        const api = await daytona();
        const sandbox = await api.get(sandboxId);
        await ensureStarted(sandbox);
        const file = `${await homeDir(sandbox)}/${WORKSPACE}/app.json`;
        let current: string;
        try {
            current = (await sandbox.fs.downloadFile(file)).toString('utf8');
        } catch {
            return false;
        }
        const updated = applyExpoIdentity(current, projectName);
        if (!updated) return false;
        if (updated !== current) await sandbox.fs.uploadFile(Buffer.from(updated), file);
        return true;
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
            // A monorepo's workspace is a link into REPO_DIR: copy the repository with it.
            `cd ${home} && tar czf ${archive} --exclude=node_modules --exclude=.next ${WORKSPACE} $([ -d ${REPO_DIR} ] && echo ${REPO_DIR})`,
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
                `${STOP_AGENT}; rm -rf ${targetHome}/${WORKSPACE} ${targetHome}/${REPO_DIR} && tar xzf ${archive} -C ${targetHome} && rm -f ${archive}`,
                300,
            );
            // node_modules were not copied; install now so the copy is immediately buildable.
            await exec(
                target,
                `cd ${targetHome}/${WORKSPACE} && if [ -f package-lock.json ]; then npm install --no-audit --no-fund; elif [ -f package.json ]; then PATH="${targetHome}/.bun/bin:$PATH" bun install; fi`,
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
     * One-off: build a template snapshot. Starts a sandbox, installs Bun, the Lathe agent and a
     * starter app, then snapshots it. `nextjs`: Daytona's default image with a Next.js starter.
     * `expo`: Node 22 with 4 GiB (Metro was OOM-killed at 1 GiB in the spike) and an Expo Router +
     * NativeWind starter served by Metro on 8081.
     */
    static async buildTemplateSnapshot(options: {
        name: string;
        agentBundle: Uint8Array;
        kind?: 'nextjs' | 'expo';
        log?: (line: string) => void;
    }): Promise<void> {
        const log = options.log ?? (() => {});
        const expo = options.kind === 'expo';
        const api = await daytona();
        log('Creating build sandbox…');
        const labels = { app: 'lathe', purpose: 'snapshot-build' };
        const sandbox = expo
            ? await api.create(
                  { image: 'node:22-bookworm', resources: { cpu: 2, memory: 4, disk: 10 }, labels },
                  { timeout: 900 },
              )
            : await api.create({ language: 'typescript', labels }, { timeout: 180 });
        try {
            const home = await homeDir(sandbox);
            const lathe = `${home}/${LATHE_DIR}`;
            const tasks = JSON.stringify([
                expo
                    ? {
                          id: 'dev',
                          name: 'Dev server',
                          // Web build for the canvas and native bundles for Expo Go, both on 8081. The agent
                          // runs with NODE_ENV=production, which would skip dev dependencies and minify.
                          command: `export NODE_ENV=development; . ${home}/${PREVIEW_ENV} 2>/dev/null; npm install --no-audit --no-fund && EXPO_NO_TELEMETRY=1 npx expo start --port ${EXPO_PREVIEW_PORT} --host lan`,
                      }
                    : { id: 'dev', name: 'Dev server', command: 'bun install && bun run dev -- -H 0.0.0.0 -p 3000' },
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

            if (expo) {
                await createExpoStarter(sandbox, home, log);
            } else {
                log('Creating Next.js starter (this takes a few minutes)…');
                await exec(
                    sandbox,
                    `cd ${home} && PATH="${home}/.bun/bin:$PATH" bunx create-next-app@16 ${WORKSPACE} --ts --tailwind --app --eslint --src-dir --use-bun --yes --disable-git`,
                    900,
                );
            }
            await exec(sandbox, `cd ${home}/${WORKSPACE} && git init -q && git add -A && git -c user.email=bot@lathe -c user.name=Lathe commit -qm "Initial commit"`);

            log('Smoke-testing the agent…');
            await rotateToken(sandbox);
            await ensureAgent(sandbox);
            await exec(sandbox, `${STOP_AGENT}; rm -f ${lathe}/token ${home}/${AGENT_LOG} ${home}/${PREVIEW_ENV}`);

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
