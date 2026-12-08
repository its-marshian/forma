import { env } from '@/env';
import { mapToBrowserUrl, mapToStoredUrl, type PreviewProxyConfig } from './preview-proxy-hosts';

/**
 * Daytona shows a "Preview URL Warning" page the first time a browser opens a sandbox preview,
 * which blocks the editor's iframe. When NEXT_PUBLIC_PREVIEW_PROXY_URL is set, previews are
 * loaded through our preview proxy (apps/web/server/src/preview-proxy.ts), which skips it.
 * Set NEXT_PUBLIC_PREVIEW_UPSTREAM_DOMAIN too for the flat production scheme (see
 * `preview-proxy-hosts.ts`). Stored frame URLs stay as Daytona URLs; only what the browser
 * loads is rewritten.
 */
const config = ((): PreviewProxyConfig | null => {
    const raw = env.NEXT_PUBLIC_PREVIEW_PROXY_URL;
    if (!raw) return null;
    try {
        return { proxy: new URL(raw), upstreamDomain: env.NEXT_PUBLIC_PREVIEW_UPSTREAM_DOMAIN || undefined };
    } catch {
        return null;
    }
})();

/** The URL the browser should load for a stored preview URL. */
export function toBrowserPreviewUrl(url: string): string {
    return config ? mapToBrowserUrl(url, config) : url;
}

/** The stored (Daytona) URL for a URL the browser loaded through the proxy. */
export function toStoredPreviewUrl(url: string): string {
    return config ? mapToStoredUrl(url, config) : url;
}
