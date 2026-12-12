/**
 * Expo Go opens an app from its dev server URL: `exps://` for https, `exp://` for http. The
 * Daytona preview URL of the Metro port serves the Expo Go manifest and bundles directly (no
 * tunnel; checked on a real phone in the Expo spike), as long as Metro was started with
 * EXPO_PACKAGER_PROXY_URL set to that same URL, so the manifest points the phone back to it.
 *
 * Pass the stored (Daytona) frame URL, never the editor's preview-proxy URL: the phone can't
 * reach `*.preview.localhost`, and Expo Go never shows Daytona's warning page anyway.
 */
export function expoGoUrl(frameUrl: string): string | null {
    let url: URL;
    try {
        url = new URL(frameUrl);
    } catch {
        return null;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const scheme = url.protocol === 'https:' ? 'exps' : 'exp';
    // Expo Go opens a screen from the path after "/--/" (Expo Router deep link).
    const path = url.pathname.replace(/^\/+|\/+$/g, '');
    return `${scheme}://${url.host}${path ? `/--/${path}` : ''}`;
}

/** Hosts a phone can't reach (this computer), so the QR code would not work. */
export function isLocalHost(frameUrl: string): boolean {
    try {
        const host = new URL(frameUrl).hostname;
        return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost');
    } catch {
        return false;
    }
}
