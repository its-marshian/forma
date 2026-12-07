import type { EditorRouter } from '@onlook/rpc';
import { createTRPCClient, createWSClient, wsLink, type TRPCClient } from '@trpc/client';
import superjson from 'superjson';
import {
    Provider,
    ProviderBackgroundCommand,
    ProviderFileWatcher,
    ProviderTask,
    ProviderTerminal,
    type CopyFileOutput,
    type CopyFilesInput,
    type CreateDirectoryInput,
    type CreateDirectoryOutput,
    type CreateSessionInput,
    type CreateSessionOutput,
    type CreateTerminalInput,
    type CreateTerminalOutput,
    type DeleteFilesInput,
    type DeleteFilesOutput,
    type DownloadFilesInput,
    type DownloadFilesOutput,
    type GetTaskInput,
    type GetTaskOutput,
    type GitStatusInput,
    type GitStatusOutput,
    type InitializeInput,
    type InitializeOutput,
    type ListFilesInput,
    type ListFilesOutput,
    type ListProjectsInput,
    type ListProjectsOutput,
    type PauseProjectInput,
    type PauseProjectOutput,
    type ReadFileInput,
    type ReadFileOutput,
    type RenameFileInput,
    type RenameFileOutput,
    type SetupInput,
    type SetupOutput,
    type StatFileInput,
    type StatFileOutput,
    type StopProjectInput,
    type StopProjectOutput,
    type TerminalBackgroundCommandInput,
    type TerminalBackgroundCommandOutput,
    type TerminalCommandInput,
    type TerminalCommandOutput,
    type WatchEvent,
    type WatchFilesInput,
    type WatchFilesOutput,
    type WriteFileInput,
    type WriteFileOutput,
} from '../../types';

/** How to reach the agent running inside a sandbox. Issued by the server; never contains the Daytona API key. */
export interface LatheAgentSession {
    /** WebSocket URL of the agent's tRPC endpoint, e.g. wss://8080-<id>.proxy.daytona.works/trpc */
    url: string;
    /** Per-sandbox token the agent was started with. */
    token: string;
}

export interface LatheAgentProviderOptions {
    sandboxId?: string;
    /** Fetches a fresh session from the Lathe server (called on connect and reconnect). */
    getSession?: (sandboxId: string) => Promise<LatheAgentSession>;
}

type AgentClient = TRPCClient<EditorRouter>;

function base64ToBytes(base64: string): Uint8Array {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
    let binary = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
        binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
    }
    return btoa(binary);
}

/**
 * Provider that talks to the Lathe sandbox agent (apps/web/server) over tRPC/WebSocket.
 * Works with any sandbox host that runs the agent (Daytona today).
 */
export class LatheAgentProvider extends Provider {
    protected readonly options: LatheAgentProviderOptions;
    private wsClient: ReturnType<typeof createWSClient> | null = null;
    private _client: AgentClient | null = null;
    private agentUrl: string | null = null;

    constructor(options: LatheAgentProviderOptions) {
        super();
        this.options = options;
    }

    protected get client(): AgentClient {
        if (!this._client) {
            throw new Error('Client not initialized');
        }
        return this._client;
    }

    async initialize(_input: InitializeInput): Promise<InitializeOutput> {
        if (!this.options.sandboxId || !this.options.getSession) {
            return {};
        }
        await this.connect();
        return {};
    }

    private async connect(): Promise<void> {
        if (!this.options.sandboxId || !this.options.getSession) {
            throw new Error('sandboxId and getSession are required to connect');
        }
        const session = await this.options.getSession(this.options.sandboxId);
        this.agentUrl = session.url;
        this.wsClient = createWSClient({
            url: session.url,
            connectionParams: { token: session.token },
            keepAlive: { enabled: true, intervalMs: 20_000, pongTimeoutMs: 5_000 },
        });
        this._client = createTRPCClient<EditorRouter>({
            links: [wsLink({ client: this.wsClient, transformer: superjson })],
        });
        await this._client.system.ping.query();
    }

    async reconnect(): Promise<void> {
        await this.destroy();
        await this.connect();
    }

    async ping(): Promise<boolean> {
        try {
            await this.client.system.ping.query();
            return true;
        } catch (error) {
            console.error('Failed to ping sandbox agent', error);
            return false;
        }
    }

    async destroy(): Promise<void> {
        await this.wsClient?.close();
        this.wsClient = null;
        this._client = null;
    }

    async reload(): Promise<boolean> {
        const task = await this.client.task.get.query({ id: 'dev' });
        if (!task) {
            return false;
        }
        await this.client.task.restart.mutate({ id: 'dev' });
        return true;
    }

    /** Install and start the project: runs the `setup` task if configured, then (re)starts `dev`. */
    async setup(_input: SetupInput): Promise<SetupOutput> {
        const setupTask = await this.client.task.get.query({ id: 'setup' });
        if (setupTask) {
            await this.client.process.run.mutate({ command: setupTask.command, timeoutMs: 600_000 });
        }
        if (await this.client.task.get.query({ id: 'dev' })) {
            await this.client.task.restart.mutate({ id: 'dev' });
        }
        return {};
    }

    // --- Files -------------------------------------------------------------

    async writeFile({ args }: WriteFileInput): Promise<WriteFileOutput> {
        try {
            const isText = typeof args.content === 'string';
            await this.client.fs.writeFile.mutate({
                path: args.path,
                content: isText ? (args.content as string) : bytesToBase64(args.content as Uint8Array),
                encoding: isText ? 'utf8' : 'base64',
                overwrite: args.overwrite ?? true,
            });
            return { success: true };
        } catch (error) {
            console.error(`Error writing remote file ${args.path}:`, error);
            return { success: false };
        }
    }

    async readFile({ args }: ReadFileInput): Promise<ReadFileOutput> {
        const result = await this.client.fs.readFile.query({ path: args.path });
        if (result.type === 'text') {
            const content = result.content;
            return { file: { type: 'text', path: args.path, content, toString: () => content } };
        }
        const base64 = result.base64;
        return {
            file: { type: 'binary', path: args.path, content: base64ToBytes(base64), toString: () => base64 },
        };
    }

    async statFile({ args }: StatFileInput): Promise<StatFileOutput> {
        return this.client.fs.stat.query({ path: args.path });
    }

    async listFiles({ args }: ListFilesInput): Promise<ListFilesOutput> {
        return this.client.fs.listFiles.query({ path: args.path });
    }

    async renameFile({ args }: RenameFileInput): Promise<RenameFileOutput> {
        await this.client.fs.rename.mutate({ oldPath: args.oldPath, newPath: args.newPath });
        return {};
    }

    async deleteFiles({ args }: DeleteFilesInput): Promise<DeleteFilesOutput> {
        await this.client.fs.remove.mutate({ path: args.path, recursive: args.recursive ?? false });
        return {};
    }

    async copyFiles({ args }: CopyFilesInput): Promise<CopyFileOutput> {
        await this.client.fs.copy.mutate({
            sourcePath: args.sourcePath,
            targetPath: args.targetPath,
            recursive: args.recursive ?? false,
            overwrite: args.overwrite ?? false,
        });
        return {};
    }

    async createDirectory({ args }: CreateDirectoryInput): Promise<CreateDirectoryOutput> {
        await this.client.fs.mkdir.mutate({ path: args.path });
        return {};
    }

    async downloadFiles(input: DownloadFilesInput): Promise<DownloadFilesOutput> {
        if (!this.agentUrl) throw new Error('Client not initialized');
        const { path } = await this.client.fs.createDownload.mutate({ path: input.args.path });
        // Same host as the agent's WebSocket endpoint, over HTTP(S); the one-time ticket is in the path.
        return { url: new URL(path, this.agentUrl.replace(/^ws/, 'http')).toString() };
    }

    async watchFiles(input: WatchFilesInput): Promise<WatchFilesOutput> {
        const watcher = new LatheAgentFileWatcher(this.client);
        await watcher.start(input);
        if (input.onFileChange) {
            const onFileChange = input.onFileChange;
            watcher.registerEventCallback((event) => onFileChange(event));
        }
        return { watcher };
    }

    // --- Processes ---------------------------------------------------------

    async createTerminal(_input: CreateTerminalInput): Promise<CreateTerminalOutput> {
        const info = await this.client.process.createTerminal.mutate();
        return { terminal: new LatheAgentTerminal(this.client, info.id, info.name) };
    }

    async getTask({ args }: GetTaskInput): Promise<GetTaskOutput> {
        const task = await this.client.task.get.query({ id: args.id });
        if (!task) {
            throw new Error(`Task ${args.id} not found`);
        }
        return { task: new LatheAgentTask(this.client, task.id, task.name, task.command) };
    }

    async runCommand({ args }: TerminalCommandInput): Promise<TerminalCommandOutput> {
        // Builds (e.g. `next build` when publishing) can take minutes; 10 min is the agent's ceiling.
        const { output } = await this.client.process.run.mutate({ command: args.command, timeoutMs: 600_000 });
        return { output };
    }

    async runBackgroundCommand({ args }: TerminalBackgroundCommandInput): Promise<TerminalBackgroundCommandOutput> {
        const info = await this.client.process.startBackground.mutate({ command: args.command });
        return { command: new LatheAgentBackgroundCommand(this.client, info.id, info.name, info.command) };
    }

    async gitStatus(_input: GitStatusInput): Promise<GitStatusOutput> {
        return this.client.system.gitStatus.query();
    }

    // --- Lifecycle (server-side; implemented by the hosting provider, e.g. DaytonaProvider) ---

    async createSession(_input: CreateSessionInput): Promise<CreateSessionOutput> {
        throw new Error('createSession must be called on the server by the sandbox host provider');
    }

    async pauseProject(_input: PauseProjectInput): Promise<PauseProjectOutput> {
        return {};
    }

    async stopProject(_input: StopProjectInput): Promise<StopProjectOutput> {
        return {};
    }

    async listProjects(_input: ListProjectsInput): Promise<ListProjectsOutput> {
        return {};
    }
}

export class LatheAgentFileWatcher extends ProviderFileWatcher {
    private subscription: { unsubscribe: () => void } | null = null;
    private readonly callbacks: ((event: WatchEvent) => Promise<void>)[] = [];

    constructor(private readonly client: AgentClient) {
        super();
    }

    async start(input: WatchFilesInput): Promise<void> {
        this.subscription = this.client.fs.watch.subscribe(
            { path: input.args.path, recursive: input.args.recursive ?? true, excludes: input.args.excludes ?? [] },
            {
                onData: (event) => {
                    for (const callback of this.callbacks) {
                        void callback(event);
                    }
                },
                onError: (error) => console.error('File watch failed', error),
            },
        );
    }

    registerEventCallback(callback: (event: WatchEvent) => Promise<void>): void {
        this.callbacks.push(callback);
    }

    async stop(): Promise<void> {
        this.subscription?.unsubscribe();
        this.subscription = null;
        this.callbacks.length = 0;
    }
}

/**
 * Streams a process's output. `open()` resolves with everything seen so far;
 * `onOutput` listeners receive chunks as they arrive.
 */
class OutputStream {
    private subscription: { unsubscribe: () => void } | null = null;
    private buffer = '';
    private readonly listeners = new Set<(data: string) => void>();
    private firstChunk: Promise<void> | null = null;

    constructor(
        private readonly client: AgentClient,
        private readonly processId: string,
    ) {}

    private ensureSubscribed(): Promise<void> {
        if (this.firstChunk) {
            return this.firstChunk;
        }
        this.firstChunk = new Promise<void>((resolve) => {
            // Don't wait forever for a quiet process.
            setTimeout(resolve, 300);
            this.subscription = this.client.process.output.subscribe(
                { id: this.processId },
                {
                    onData: (chunk) => {
                        this.buffer += chunk;
                        for (const listener of this.listeners) {
                            listener(chunk);
                        }
                        resolve();
                    },
                    onError: (error) => {
                        console.error(`Output stream for ${this.processId} failed`, error);
                        resolve();
                    },
                },
            );
        });
        return this.firstChunk;
    }

    async open(): Promise<string> {
        await this.ensureSubscribed();
        return this.buffer;
    }

    onOutput(callback: (data: string) => void): () => void {
        this.listeners.add(callback);
        void this.ensureSubscribed();
        return () => {
            this.listeners.delete(callback);
        };
    }

    /** After a restart the agent clears its buffer and keeps streaming on the same subscription. */
    reset(): void {
        this.buffer = '';
    }

    close(): void {
        this.subscription?.unsubscribe();
        this.subscription = null;
        this.listeners.clear();
    }
}

export class LatheAgentTerminal extends ProviderTerminal {
    private readonly stream: OutputStream;

    constructor(
        private readonly client: AgentClient,
        private readonly _id: string,
        private readonly _name: string,
    ) {
        super();
        this.stream = new OutputStream(client, _id);
    }

    get id(): string {
        return this._id;
    }

    get name(): string {
        return this._name;
    }

    open(): Promise<string> {
        return this.stream.open();
    }

    async write(input: string): Promise<void> {
        await this.client.process.write.mutate({ id: this._id, data: input });
    }

    async run(input: string): Promise<void> {
        await this.write(`${input}\n`);
    }

    async kill(): Promise<void> {
        this.stream.close();
        await this.client.process.kill.mutate({ id: this._id });
    }

    onOutput(callback: (data: string) => void): () => void {
        return this.stream.onOutput(callback);
    }
}

export class LatheAgentTask extends ProviderTask {
    private readonly stream: OutputStream;

    constructor(
        private readonly client: AgentClient,
        private readonly _id: string,
        private readonly _name: string,
        private readonly _command: string,
    ) {
        super();
        this.stream = new OutputStream(client, _id);
    }

    get id(): string {
        return this._id;
    }

    get name(): string {
        return this._name;
    }

    get command(): string {
        return this._command;
    }

    async open(): Promise<string> {
        // Make sure the task process exists before streaming its output.
        await this.client.task.run.mutate({ id: this._id });
        return this.stream.open();
    }

    async run(): Promise<void> {
        await this.client.task.run.mutate({ id: this._id });
    }

    async restart(): Promise<void> {
        await this.client.task.restart.mutate({ id: this._id });
        this.stream.reset();
    }

    async stop(): Promise<void> {
        await this.client.task.stop.mutate({ id: this._id });
    }

    onOutput(callback: (data: string) => void): () => void {
        return this.stream.onOutput(callback);
    }
}

export class LatheAgentBackgroundCommand extends ProviderBackgroundCommand {
    private readonly stream: OutputStream;

    constructor(
        private readonly client: AgentClient,
        private readonly _id: string,
        private readonly _name: string | undefined,
        private readonly _command: string,
    ) {
        super();
        this.stream = new OutputStream(client, _id);
    }

    get name(): string | undefined {
        return this._name;
    }

    get command(): string {
        return this._command;
    }

    open(): Promise<string> {
        return this.stream.open();
    }

    async restart(): Promise<void> {
        await this.client.process.restart.mutate({ id: this._id });
        this.stream.reset();
    }

    async kill(): Promise<void> {
        this.stream.close();
        await this.client.process.kill.mutate({ id: this._id });
    }

    onOutput(callback: (data: string) => void): () => void {
        return this.stream.onOutput(callback);
    }
}
