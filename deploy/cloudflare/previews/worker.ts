/**
 * Sandbox previews on latheai.tech: `3000-<sandbox>.latheai.tech` is forwarded to the same label
 * under Daytona's preview domain, with the header that skips Daytona's warning page. This is the
 * Cloudflare version of `apps/web/server/src/preview-proxy.ts` and uses the same host rules, so it
 * only ever forwards to Daytona preview hosts.
 *
 * Previews run users' code, so they stay on their own domain, away from the app's cookies.
 */
import {
    forwardsHost,
    upstreamForHost,
} from '../../../apps/web/server/src/preview-hosts';

interface Env {
    PREVIEW_PROXY_HOST: string;
    PREVIEW_UPSTREAM_DOMAIN: string;
}

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        const url = new URL(request.url);
        const publicHost = url.host;
        const upstream = upstreamForHost(publicHost, {
            proxyHost: env.PREVIEW_PROXY_HOST,
            upstreamDomain: env.PREVIEW_UPSTREAM_DOMAIN,
        });
        if (!upstream) {
            return new Response('Unknown preview host', { status: 404 });
        }

        url.protocol = 'https:';
        url.host = upstream;
        url.port = '';
        const forwarded = new Request(url, request);
        forwarded.headers.set('x-daytona-skip-preview-warning', 'true');
        forwarded.headers.set('x-forwarded-proto', 'https');
        if (forwardsHost(upstream)) forwarded.headers.set('x-forwarded-host', publicHost);
        else forwarded.headers.delete('x-forwarded-host');

        let response: Response;
        try {
            response = await fetch(forwarded, { redirect: 'manual' });
        } catch (error) {
            return new Response(`Preview unreachable: ${String(error)}`, { status: 502 });
        }
        // A WebSocket (Next.js hot reload) is passed straight through.
        if (response.status === 101) return response;

        const location = response.headers.get('location');
        if (!location) return response;
        const headers = new Headers(response.headers);
        headers.set('location', rewriteLocation(location, upstream, publicHost));
        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
        });
    },
};

/** Absolute redirects back to the Daytona host are moved onto ours. */
function rewriteLocation(location: string, upstream: string, publicHost: string): string {
    try {
        const url = new URL(location);
        if (url.hostname === upstream) {
            return `https://${publicHost}${url.pathname}${url.search}${url.hash}`;
        }
    } catch {
        // relative redirect: fine as it is
    }
    return location;
}
