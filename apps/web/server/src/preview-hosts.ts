/**
 * Which Daytona preview host a proxy request is for. Mirrors the client's mapping in
 * `apps/web/client/src/utils/preview-proxy-hosts.ts` (kept separate so the proxy has no
 * workspace dependencies and deploys on its own).
 *
 * - Nested (dev, no upstream domain): `3000-<id>.daytonaproxy01.net.preview.localhost`
 * - Flat (production, upstream domain set): `3000-<id>.preview.getlatheai.com`
 */
export interface PreviewHostConfig {
    /** Our proxy's host suffix without the port, e.g. preview.localhost or preview.getlatheai.com. */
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
