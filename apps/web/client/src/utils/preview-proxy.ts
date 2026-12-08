import { env } from '@/env';

/**
 * Daytona shows a "Preview URL Warning" page the first time a browser opens a sandbox preview,
 * which blocks the editor's iframe. When NEXT_PUBLIC_PREVIEW_PROXY_URL is set, previews are
 * loaded through our preview proxy (apps/web/server/src/preview-proxy.ts), which skips it.
 *
 * Stored frame URLs stay as Daytona URLs; only what the browser loads is rewritten:
 *   https://3000-<id>.daytonaproxy01.net/a  →  http://3000-<id>.daytonaproxy01.net.preview.localhost:4100/a
 */
const proxy = (() => {
    const raw = env.NEXT_PUBLIC_PREVIEW_PROXY_URL;
    if (!raw) return null;
    try {
        return new URL(raw);
    } catch {
        return null;
    }
})();

const DAYTONA_PREVIEW_HOST = /^\d{2,5}-[0-9a-f-]{8,64}\.[a-z0-9.-]*daytona[a-z0-9.-]*$/i;

/** The URL the browser should load for a stored preview URL. */
export function toBrowserPreviewUrl(url: string): string {
    if (!proxy) return url;
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' || !DAYTONA_PREVIEW_HOST.test(parsed.hostname)) return url;
        return `${proxy.protocol}//${parsed.hostname}.${proxy.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
        return url;
    }
}

/** The stored (Daytona) URL for a URL the browser loaded through the proxy. */
export function toStoredPreviewUrl(url: string): string {
    if (!proxy) return url;
    try {
        const parsed = new URL(url);
        const suffix = `.${proxy.host}`;
        if (!parsed.host.endsWith(suffix)) return url;
        const upstream = parsed.host.slice(0, -suffix.length);
        if (!DAYTONA_PREVIEW_HOST.test(upstream)) return url;
        return `https://${upstream}${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
        return url;
    }
}
