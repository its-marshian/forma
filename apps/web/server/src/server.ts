import path from 'node:path';
import ws from '@fastify/websocket';
import { fastifyTRPCPlugin, type FastifyTRPCPluginOptions } from '@trpc/server/adapters/fastify';
import fastify from 'fastify';
import type { AgentConfig } from './agent/config';
import { ProcessManager } from './agent/processes';
import { DownloadTickets, zipDirectory } from './agent/zip';
import { appRouter, type AppRouter } from './router';
import { createContextFactory } from './router/context';

/**
 * The Lathe sandbox agent: runs inside each user sandbox and gives the editor
 * file, watch, terminal and task access over tRPC/WebSocket, guarded by a per-sandbox token.
 */
export function createServer(config: AgentConfig) {
    const server = fastify({ logger: config.dev, routerOptions: { maxParamLength: 5000 } });
    const processes = new ProcessManager();
    const downloads = new DownloadTickets();

    server.register(ws);
    server.register(fastifyTRPCPlugin, {
        prefix: config.prefix,
        useWSS: true,
        trpcOptions: {
            router: appRouter,
            createContext: createContextFactory({ config, processes, downloads }),
            onError({ path, error }) {
                if (error.code !== 'UNAUTHORIZED') {
                    server.log.error({ path, err: error }, 'agent procedure failed');
                }
            },
        },
    } satisfies FastifyTRPCPluginOptions<AppRouter>);

    server.get('/', async () => ({ name: 'lathe-agent', ok: true }));

    // Zip download for a ticket issued by `fs.createDownload` (the ticket is the credential, used once).
    server.get<{ Params: { ticket: string } }>('/download/:ticket', async (request, reply) => {
        const absolutePath = downloads.redeem(request.params.ticket);
        if (!absolutePath) {
            return reply.code(404).send({ error: 'Download link expired or already used' });
        }
        const zip = await zipDirectory(absolutePath);
        const name = (path.basename(absolutePath) || 'project').replace(/[^\w.-]/g, '_');
        return reply
            .header('content-type', 'application/zip')
            .header('content-disposition', `attachment; filename="${name}.zip"`)
            .header('cache-control', 'no-store')
            .send(zip);
    });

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
