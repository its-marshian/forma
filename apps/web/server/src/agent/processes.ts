import { spawn, type ChildProcess } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';

/** Keep at most this much output per process so a reconnecting editor can catch up. */
const MAX_BUFFER_CHARS = 200_000;

export type ProcessKind = 'terminal' | 'command' | 'task';

export interface ProcessInfo {
    id: string;
    name: string;
    command: string;
    kind: ProcessKind;
    running: boolean;
    exitCode: number | null;
}

interface ManagedProcess extends ProcessInfo {
    child: ChildProcess | null;
    buffer: string;
    events: EventEmitter;
}

export interface StartOptions {
    id?: string;
    name?: string;
    command: string;
    kind: ProcessKind;
    cwd: string;
}

const isWindows = process.platform === 'win32';

/**
 * Build the argv for a process. Interactive terminals on Linux run under `script`
 * so the shell gets a real PTY (prompts, colours, Ctrl-C) without a native module.
 */
function shellArgv(command: string, kind: ProcessKind): [string, string[]] {
    if (isWindows) {
        return kind === 'terminal' ? ['cmd.exe', []] : ['cmd.exe', ['/d', '/s', '/c', command]];
    }
    if (kind === 'terminal') {
        return process.platform === 'linux'
            ? ['script', ['-qfc', command, '/dev/null']]
            : ['bash', ['-i']];
    }
    return ['bash', ['-lc', command]];
}

export class ProcessManager {
    private readonly processes = new Map<string, ManagedProcess>();

    list(): ProcessInfo[] {
        return [...this.processes.values()].map(toInfo);
    }

    get(id: string): ProcessInfo | null {
        const proc = this.processes.get(id);
        return proc ? toInfo(proc) : null;
    }

    start(options: StartOptions): ProcessInfo {
        const id = options.id ?? randomUUID();
        const existing = this.processes.get(id);
        if (existing?.running) {
            return toInfo(existing);
        }
        const proc: ManagedProcess = existing ?? {
            id,
            name: options.name ?? options.command,
            command: options.command,
            kind: options.kind,
            running: false,
            exitCode: null,
            child: null,
            buffer: '',
            events: new EventEmitter(),
        };
        proc.events.setMaxListeners(50);
        this.processes.set(id, proc);
        this.spawnInto(proc, options.cwd);
        return toInfo(proc);
    }

    write(id: string, data: string): void {
        const proc = this.require(id);
        if (!proc.child?.stdin?.writable) {
            throw new Error(`Process ${id} is not accepting input`);
        }
        proc.child.stdin.write(data);
    }

    async kill(id: string): Promise<void> {
        const proc = this.processes.get(id);
        if (!proc?.child || !proc.running) {
            return;
        }
        const child = proc.child;
        const exited = new Promise<void>((resolve) => child.once('exit', () => resolve()));
        killTree(child);
        const timeout = new Promise<void>((resolve) => setTimeout(resolve, 5_000));
        await Promise.race([exited, timeout]);
        if (proc.running) {
            killTree(child, 'SIGKILL');
        }
    }

    async restart(id: string, cwd: string): Promise<ProcessInfo> {
        const proc = this.require(id);
        await this.kill(id);
        proc.buffer = '';
        this.spawnInto(proc, cwd);
        return toInfo(proc);
    }

    async remove(id: string): Promise<void> {
        await this.kill(id);
        this.processes.get(id)?.events.removeAllListeners();
        this.processes.delete(id);
    }

    /** Buffered output so far, then every new chunk until `signal` aborts. */
    async *output(id: string, signal?: AbortSignal): AsyncGenerator<string> {
        const proc = this.require(id);
        const queue: string[] = [];
        let wake: (() => void) | null = null;
        const onData = (chunk: string) => {
            queue.push(chunk);
            wake?.();
        };
        const onAbort = () => wake?.();
        proc.events.on('data', onData);
        signal?.addEventListener('abort', onAbort);
        try {
            if (proc.buffer) {
                yield proc.buffer;
            }
            while (!signal?.aborted) {
                if (queue.length === 0) {
                    await new Promise<void>((resolve) => (wake = resolve));
                    wake = null;
                    continue;
                }
                yield queue.splice(0, queue.length).join('');
            }
        } finally {
            proc.events.off('data', onData);
            signal?.removeEventListener('abort', onAbort);
        }
    }

    /** Run a command to completion and return its combined output. */
    run(command: string, cwd: string, timeoutMs = 120_000): Promise<{ output: string; exitCode: number | null }> {
        return new Promise((resolve, reject) => {
            const [file, args] = shellArgv(command, 'command');
            const child = spawn(file, args, { cwd, env: process.env, detached: !isWindows });
            let output = '';
            const append = (chunk: Buffer) => {
                output += chunk.toString();
                if (output.length > MAX_BUFFER_CHARS) {
                    output = output.slice(-MAX_BUFFER_CHARS);
                }
            };
            child.stdout?.on('data', append);
            child.stderr?.on('data', append);
            const timer = setTimeout(() => {
                killTree(child, 'SIGKILL');
                output += `\n[lathe-agent] command timed out after ${timeoutMs}ms\n`;
            }, timeoutMs);
            child.on('error', (error) => {
                clearTimeout(timer);
                reject(error);
            });
            child.on('close', (exitCode) => {
                clearTimeout(timer);
                resolve({ output, exitCode });
            });
        });
    }

    async disposeAll(): Promise<void> {
        await Promise.all([...this.processes.keys()].map((id) => this.remove(id)));
    }

    private spawnInto(proc: ManagedProcess, cwd: string): void {
        const [file, args] = shellArgv(proc.command, proc.kind);
        const child = spawn(file, args, {
            cwd,
            env: { ...process.env, TERM: 'xterm-256color', FORCE_COLOR: '1' },
            detached: !isWindows,
        });
        proc.child = child;
        proc.running = true;
        proc.exitCode = null;

        const emit = (chunk: string) => {
            proc.buffer += chunk;
            if (proc.buffer.length > MAX_BUFFER_CHARS) {
                proc.buffer = proc.buffer.slice(-MAX_BUFFER_CHARS);
            }
            proc.events.emit('data', chunk);
        };
        child.stdout?.on('data', (chunk: Buffer) => emit(chunk.toString()));
        child.stderr?.on('data', (chunk: Buffer) => emit(chunk.toString()));
        child.on('error', (error) => emit(`\n[lathe-agent] failed to start: ${error.message}\n`));
        child.on('exit', (code) => {
            if (proc.child !== child) {
                return; // a restart already replaced this child
            }
            proc.running = false;
            proc.exitCode = code;
            emit(`\n[lathe-agent] process exited with code ${code}\n`);
        });
    }

    private require(id: string): ManagedProcess {
        const proc = this.processes.get(id);
        if (!proc) {
            throw new Error(`Process ${id} not found`);
        }
        return proc;
    }
}

function killTree(child: ChildProcess, signal: NodeJS.Signals = 'SIGTERM'): void {
    if (child.pid === undefined) {
        return;
    }
    try {
        if (isWindows) {
            spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']);
        } else {
            // negative pid = the whole process group (dev servers spawn children)
            process.kill(-child.pid, signal);
        }
    } catch {
        child.kill(signal);
    }
}

function toInfo(proc: ManagedProcess): ProcessInfo {
    return {
        id: proc.id,
        name: proc.name,
        command: proc.command,
        kind: proc.kind,
        running: proc.running,
        exitCode: proc.exitCode,
    };
}
