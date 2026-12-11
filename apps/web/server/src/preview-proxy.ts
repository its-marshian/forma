/**
 * Preview proxy: serves Daytona sandbox previews from our own domain so browsers never see
 * Daytona's "Preview URL Warning" page (it blocks the editor's iframe until someone clicks it).
 * This is Daytona's documented "custom preview proxy": we forward each request to the sandbox
 * with `X-Daytona-Skip-Preview-Warning: true`.
 *
 * A preview at `https://3000-<sandbox>.daytonaproxy01.net/path` is served at
 * `http://3000-<sandbox>.daytonaproxy01.net.<PREVIEW_PROXY_HOST>/path`; the upstream host is
 * the request host minus our suffix. In dev that is `*.preview.localhost:4100`, which browsers
 * resolve to this machine without any DNS setup. The client does the same mapping in
 * `apps/web/client/src/utils/preview-proxy.ts`.
 *
 *   bun run preview-proxy            (from apps/web/server)
 *
 * Production uses flat hosts instead (`3000-<sandbox>.preview.latheai.tech`) so one wildcard
 * certificate covers every preview: set PREVIEW_UPSTREAM_DOMAIN to Daytona's preview domain.
 * TLS is terminated in front of this process; its `x-forwarded-proto` is passed on.
 *
 * Env: PREVIEW_PROXY_PORT (default 4100), PREVIEW_PROXY_HOST (default preview.localhost),
 * PREVIEW_UPSTREAM_DOMAIN (unset in dev; e.g. daytonaproxy01.net in production).
 */
import type { ServerWebSocket } from 'bun';
import { forwardsHost, upstreamForHost, type PreviewHostConfig } from './preview-hosts';

const PORT = Number(process.env.PREVIEW_PROXY_PORT ?? 4100);
const HOSTS: PreviewHostConfig = {
    proxyHost: process.env.PREVIEW_PROXY_HOST ?? 'preview.localhost',
    upstreamDomain: process.env.PREVIEW_UPSTREAM_DOMAIN || undefined,
};

// Hop-by-hop and host-specific headers that must not be forwarded as-is.
const DROP_REQUEST = ['host', 'connection', 'keep-alive', 'upgrade', 'proxy-connection', 'te', 'transfer-encoding', 'accept-encoding'];
const DROP_RESPONSE = ['connection', 'keep-alive', 'transfer-encoding', 'content-encoding', 'content-length'];

function upstreamHost(req: Request): string | null {
    return upstreamForHost(req.headers.get('host') ?? '', HOSTS);
}

/** The scheme the browser used: https behind our TLS terminator, http in dev. */
function publicProto(req: Request): 'http' | 'https' {
    return req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https' ? 'https' : 'http';
}

function upstreamHeaders(req: Request, upstream: string): Headers {
    const headers = new Headers(req.headers);
    for (const name of DROP_REQUEST) headers.delete(name);
    const websocketHeaders: string[] = [];
    headers.forEach((_value, name) => {
        if (name.startsWith('sec-websocket-')) websocketHeaders.push(name);
    });
    for (const name of websocketHeaders) headers.delete(name);
    headers.set('x-daytona-skip-preview-warning', 'true');
    if (forwardsHost(upstream)) headers.set('x-forwarded-host', req.headers.get('host') ?? upstream);
    headers.set('x-forwarded-proto', publicProto(req));
    return headers;
}

function headersToRecord(headers: Headers): Record<string, string> {
    const record: Record<string, string> = {};
    headers.forEach((value, name) => {
        record[name] = value;
    });
    return record;
}

/** Rewrite absolute redirects back to the Daytona host onto our host. */
function rewriteLocation(location: string, upstream: string, req: Request): string {
    try {
        const url = new URL(location);
        if (url.hostname === upstream) {
            return `${publicProto(req)}://${req.headers.get('host')}${url.pathname}${url.search}${url.hash}`;
        }
    } catch {
        // relative redirect: fine as-is
    }
    return location;
}

interface SocketData {
    target: string;
    headers: Record<string, string>;
    protocols: string[];
    upstream?: WebSocket;
    pending: (string | Buffer)[];
}

const server = Bun.serve<SocketData, never>({
    port: PORT,
    idleTimeout: 120,
    async fetch(req, srv) {
        const upstream = upstreamHost(req);
        if (!upstream) {
            return new Response('Unknown preview host', { status: 404 });
        }
        const url = new URL(req.url);
        const path = `${url.pathname}${url.search}`;

        if (req.headers.get('upgrade')?.toLowerCase() === 'websocket') {
            const protocols = (req.headers.get('sec-websocket-protocol') ?? '')
                .split(',')
                .map((p) => p.trim())
                .filter(Boolean);
            const ok = srv.upgrade(req, {
                data: {
                    target: `wss://${upstream}${path}`,
                    headers: headersToRecord(upstreamHeaders(req, upstream)),
                    protocols,
                    pending: [],
                },
            });
            return ok ? undefined : new Response('WebSocket upgrade failed', { status: 400 });
        }

        let res: Response;
        try {
            res = await fetch(`https://${upstream}${path}`, {
                method: req.method,
                headers: upstreamHeaders(req, upstream),
                body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.arrayBuffer(),
                redirect: 'manual',
            });
        } catch (error) {
            return new Response(`Preview unreachable: ${String(error)}`, { status: 502 });
        }
        const headers = new Headers(res.headers);
        for (const name of DROP_RESPONSE) headers.delete(name);
        const location = headers.get('location');
        if (location) headers.set('location', rewriteLocation(location, upstream, req));
        return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    },
    websocket: {
        open(ws: ServerWebSocket<SocketData>) {
            const { target, headers, protocols } = ws.data;
            // Bun's WebSocket client accepts headers, which browsers' does not.
            const upstream = new WebSocket(target, { headers, protocols } as unknown as string[]);
            upstream.binaryType = 'nodebuffer' as BinaryType;
            ws.data.upstream = upstream;
            upstream.onopen = () => {
                for (const message of ws.data.pending) upstream.send(message);
                ws.data.pending = [];
            };
            upstream.onmessage = (event) => ws.send(event.data as string | Buffer);
            upstream.onclose = (event) => ws.close(event.code === 1005 ? 1000 : event.code, event.reason);
            upstream.onerror = () => ws.close(1011, 'upstream error');
        },
        message(ws, message) {
            const upstream = ws.data.upstream;
            if (upstream?.readyState === WebSocket.OPEN) {
                upstream.send(message);
            } else {
                ws.data.pending.push(message);
            }
        },
        close(ws) {
            ws.data.upstream?.close();
        },
    },
});

console.log(
    `Preview proxy on port ${server.port} for *.${HOSTS.proxyHost}` +
        (HOSTS.upstreamDomain ? ` (flat hosts → *.${HOSTS.upstreamDomain})` : ' (nested hosts)'),
);
