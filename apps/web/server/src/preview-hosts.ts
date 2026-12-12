/**
 * Which Daytona preview host a proxy request is for. Mirrors the client's mapping in
 * `apps/web/client/src/utils/preview-proxy-hosts.ts` (kept separate so the proxy has no
 * workspace dependencies and deploys on its own).
 *
 * - Nested (dev, no upstream domain): `3000-<id>.daytonaproxy01.net.preview.localhost`
 * - Flat (production, upstream domain set): `3000-<id>.preview.latheai.tech`
 */
export interface PreviewHostConfig {
    /** Our proxy's host suffix without the port, e.g. preview.localhost or preview.latheai.tech. */
    proxyHost: string;
    /** Daytona's preview domain (e.g. daytonaproxy01.net). Set it to use the flat scheme. */
    upstreamDomain?: string;
}

/** Only Daytona preview hosts (`<port>-<sandbox id>.<daytona proxy domain>`): never an open proxy. */
const UPSTREAM_HOST = /^\d{2,5}-[0-9a-f-]{8,64}\.[a-z0-9.-]*daytona[a-z0-9.-]*$/i;
const PREVIEW_LABEL = /^\d{2,5}-[0-9a-f-]{8,64}$/i;

/** The Daytona host to forward to, or null when the request host is not one of ours. */
export function upstreamForHost(requestHost: string, config: PreviewHostConfig): string | null {
    const host = requestHost.replace(/:\d+$/, '').toLowerCase();
    const suffix = `.${config.proxyHost.toLowerCase()}`;
    if (!host.endsWith(suffix)) return null;
    const front = host.slice(0, -suffix.length);
    if (config.upstreamDomain) {
        if (!PREVIEW_LABEL.test(front)) return null;
        const upstream = `${front}.${config.upstreamDomain.toLowerCase()}`;
        return UPSTREAM_HOST.test(upstream) ? upstream : null;
    }
    return UPSTREAM_HOST.test(front) ? front : null;
}

/** Expo's Metro dev server (mobile apps): the web build for the canvas and Expo Go's bundles. */
const METRO_PORT = 8081;

/**
 * Whether to tell the upstream our public host in `x-forwarded-host`. Next.js needs it (server
 * actions compare it with the page's origin). Metro must not get it: Daytona's proxy appends its
 * own host, and Metro builds `new URL(path, proto + '://' + x-forwarded-host)` from the whole
 * comma-separated list, which throws "Invalid URL" on every request.
 */
export function forwardsHost(upstream: string): boolean {
    return !upstream.startsWith(`${METRO_PORT}-`);
}
