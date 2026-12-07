import ws from '@fastify/websocket';
import { fastifyTRPCPlugin, type FastifyTRPCPluginOptions } from '@trpc/server/adapters/fastify';
import fastify from 'fastify';
import type { AgentConfig } from './agent/config';
import { ProcessManager } from './agent/processes';
import { appRouter, type AppRouter } from './router';
import { createContextFactory } from './router/context';

/**
 * The Lathe sandbox agent: runs inside each user sandbox and gives the editor
 * file, watch, terminal and task access over tRPC/WebSocket, guarded by a per-sandbox token.
 */
export function createServer(config: AgentConfig) {
    const server = fastify({ logger: config.dev, routerOptions: { maxParamLength: 5000 } });
    const processes = new ProcessManager();

    server.register(ws);
    server.register(fastifyTRPCPlugin, {
        prefix: config.prefix,
        useWSS: true,
        trpcOptions: {
            router: appRouter,
            createContext: createContextFactory({ config, processes }),
            onError({ path, error }) {
                if (error.code !== 'UNAUTHORIZED') {
                    server.log.error({ path, err: error }, 'agent procedure failed');
                }
            },
        },
    } satisfies FastifyTRPCPluginOptions<AppRouter>);

    server.get('/', async () => ({ name: 'lathe-agent', ok: true }));

    const start = async () => {
        await server.listen({ port: config.port, host: '0.0.0.0' });
        // Start configured tasks (e.g. the dev server) as soon as the sandbox boots.
        for (const task of config.tasks) {
            processes.start({ id: task.id, name: task.name, command: task.command, kind: 'task', cwd: config.workspaceDir });
        }
    };

    const stop = async () => {
        await processes.disposeAll();
        await server.close();
    };

    return { server, processes, start, stop };
}
