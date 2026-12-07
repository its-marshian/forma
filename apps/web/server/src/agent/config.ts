import path from 'node:path';

export interface AgentTask {
    id: string;
    name: string;
    command: string;
}

export interface AgentConfig {
    /** Shared secret the editor must present. Required: the agent refuses to start without it. */
    token: string;
    /** Directory the agent is allowed to read and write. Every path is resolved inside it. */
    workspaceDir: string;
    port: number;
    prefix: string;
    tasks: AgentTask[];
    dev: boolean;
}

const DEFAULT_TASKS: AgentTask[] = [{ id: 'dev', name: 'Dev server', command: 'bun run dev' }];

function parseTasks(raw: string | undefined): AgentTask[] {
    if (!raw) {
        return DEFAULT_TASKS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
        throw new Error('LATHE_AGENT_TASKS must be a JSON array');
    }
    return parsed.map((task, index) => {
        const t = task as Partial<AgentTask>;
        if (!t.id || !t.command) {
            throw new Error(`LATHE_AGENT_TASKS[${index}] needs "id" and "command"`);
        }
        return { id: t.id, name: t.name ?? t.id, command: t.command };
    });
}

export function loadAgentConfig(env: Record<string, string | undefined> = process.env): AgentConfig {
    const token = env.LATHE_AGENT_TOKEN;
    if (!token || token.length < 32) {
        throw new Error('LATHE_AGENT_TOKEN must be set to a random secret of at least 32 characters');
    }
    return {
        token,
        workspaceDir: path.resolve(env.LATHE_WORKSPACE_DIR ?? process.cwd()),
        port: Number(env.LATHE_AGENT_PORT ?? 8080),
        prefix: env.LATHE_AGENT_PREFIX ?? '/trpc',
        tasks: parseTasks(env.LATHE_AGENT_TASKS),
        dev: env.NODE_ENV !== 'production',
    };
}
