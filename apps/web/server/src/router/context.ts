import { timingSafeEqual } from 'node:crypto';
import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify';
import type { AgentConfig } from '../agent/config';
import type { ProcessManager } from '../agent/processes';
import type { DownloadTickets } from '../agent/zip';

export interface AgentServices {
    config: AgentConfig;
    processes: ProcessManager;
    downloads: DownloadTickets;
}

function tokensMatch(expected: string, provided: string | undefined): boolean {
    if (!provided) {
        return false;
    }
    const a = Buffer.from(expected);
    const b = Buffer.from(provided);
    return a.length === b.length && timingSafeEqual(a, b);
}

function readToken(opts: CreateFastifyContextOptions): string | undefined {
    // WebSocket clients send it in connectionParams; HTTP clients in the Authorization header.
    const fromParams = opts.info.connectionParams?.token;
    if (fromParams) {
        return fromParams;
    }
    const header = opts.req.headers.authorization;
    return header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
}

export function createContextFactory(services: AgentServices) {
    return (opts: CreateFastifyContextOptions) => ({
        ...services,
        authenticated: tokensMatch(services.config.token, readToken(opts)),
    });
}

export type Context = ReturnType<ReturnType<typeof createContextFactory>>;
