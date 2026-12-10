/** Names people can't take, because they look official or clash with our own services. */
const RESERVED = new Set([
    'www', 'api', 'app', 'admin', 'mail', 'email', 'smtp', 'ftp', 'static', 'cdn', 'assets', 'docs', 'help',
    'support', 'status', 'blog', 'dashboard', 'login', 'signin', 'signup', 'auth', 'account', 'billing',
    'lathe', 'getlathe', 'getlatheai', 'latheai', 'onlook', 'preview', 'staging', 'dev', 'test',
]);

export const SITE_NAME_MIN = 3;
export const SITE_NAME_MAX = 40;

export type SiteNameProblem = 'tooShort' | 'tooLong' | 'reserved' | 'invalid';

/** Turns any text ("Mary's Café & Bakery") into a web-address name ("marys-cafe-bakery"). */
export function toSiteName(text: string): string {
    return text
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, SITE_NAME_MAX)
        .replace(/-+$/g, '');
}

/** Why a name can't be used, or null when it can. Expects a name already passed through `toSiteName`. */
export function siteNameProblem(name: string): SiteNameProblem | null {
    if (name.length < SITE_NAME_MIN) return 'tooShort';
    if (name.length > SITE_NAME_MAX) return 'tooLong';
    if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name)) return 'invalid';
    if (RESERVED.has(name)) return 'reserved';
    return null;
}

/**
 * Names to try for a project, best first: its own name, then the name with a short code from the
 * project id, so two "My Bakery" projects still get readable, different addresses.
 */
export function siteNameCandidates(projectName: string, projectId: string): string[] {
    const base = toSiteName(projectName);
    const code = projectId.replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase();
    const usable = siteNameProblem(base) === null;
    // Without a usable name, every such project would want plain "site": only offer the coded one.
    const stem = usable ? base : 'site';
    const withCode = `${stem.slice(0, SITE_NAME_MAX - code.length - 1).replace(/-+$/g, '')}-${code}`;
    return usable ? [base, withCode] : [withCode];
}
