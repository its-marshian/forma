/**
 * Pure host mapping for the preview proxy (apps/web/server/src/preview-proxy.ts mirrors it).
 * Two schemes:
 *
 * - Nested (dev, no upstream domain set): the whole Daytona host goes in front of the proxy host.
 *     https://3000-<id>.daytonaproxy01.net/a  →  http://3000-<id>.daytonaproxy01.net.preview.localhost:4100/a
 * - Flat (production, upstream domain set): only the first label is kept, so a single wildcard
 *   certificate (`*.preview.getlatheai.com`) covers every preview.
 *     https://3000-<id>.daytonaproxy01.net/a  →  https://3000-<id>.preview.getlatheai.com/a
 */
export interface PreviewProxyConfig {
    /** Where the proxy is served, e.g. http://preview.localhost:4100 or https://preview.getlatheai.com. */
    proxy: URL;
    /** Daytona's preview domain (e.g. daytonaproxy01.net). Set it to use the flat scheme. */
    upstreamDomain?: string;
}

const DAYTONA_PREVIEW_HOST = /^\d{2,5}-[0-9a-f-]{8,64}\.[a-z0-9.-]*daytona[a-z0-9.-]*$/i;
const PREVIEW_LABEL = /^\d{2,5}-[0-9a-f-]{8,64}$/i;

export function mapToBrowserUrl(url: string, config: PreviewProxyConfig): string {
    try {
        const parsed = new URL(url);
        const host = parsed.hostname.toLowerCase();
        if (parsed.protocol !== 'https:' || !DAYTONA_PREVIEW_HOST.test(host)) return url;
        const rest = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        const { proxy, upstreamDomain } = config;
        if (upstreamDomain) {
            const suffix = `.${upstreamDomain.toLowerCase()}`;
            if (!host.endsWith(suffix)) return url;
            const label = host.slice(0, -suffix.length);
            if (!PREVIEW_LABEL.test(label)) return url;
            return `${proxy.protocol}//${label}.${proxy.host}${rest}`;
        }
        return `${proxy.protocol}//${host}.${proxy.host}${rest}`;
    } catch {
        return url;
    }
}

export function mapToStoredUrl(url: string, config: PreviewProxyConfig): string {
    try {
        const parsed = new URL(url);
        const { proxy, upstreamDomain } = config;
        const suffix = `.${proxy.host}`;
        const host = parsed.host.toLowerCase();
        if (!host.endsWith(suffix)) return url;
        const front = host.slice(0, -suffix.length);
        const rest = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        if (upstreamDomain) {
            if (!PREVIEW_LABEL.test(front)) return url;
            return `https://${front}.${upstreamDomain.toLowerCase()}${rest}`;
        }
        if (!DAYTONA_PREVIEW_HOST.test(front)) return url;
        return `https://${front}${rest}`;
    } catch {
        return url;
    }
}
