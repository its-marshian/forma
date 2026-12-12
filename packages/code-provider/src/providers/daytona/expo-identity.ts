/**
 * The app's identity in `app.json`, taken from the project name when a mobile app is created:
 * what people see under the icon, the Expo slug, the deep-link scheme, and the iOS bundle ID and
 * Android package that the App Store and Google Play know the app by. The bundle IDs are
 * placeholders (`com.<name>.app`); the store guide in the starter's README says to put the
 * owner's own domain there before the first store build, because they can't change afterwards.
 */
export interface ExpoAppIdentity {
    name: string;
    slug: string;
    scheme: string;
    bundleIdentifier: string;
}

const FALLBACK = 'myapp';

function asciiWords(name: string): string[] {
    return name
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/['\u2019]/g, '')
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
}

export function expoAppIdentity(projectName: string): ExpoAppIdentity {
    const name = projectName.trim().slice(0, 30) || 'My app';
    const words = asciiWords(name);
    const slug = words.join('-').slice(0, 40).replace(/-+$/, '') || FALLBACK;
    // Bundle ID and package segments: letters and digits, starting with a letter.
    let compact = words.join('').slice(0, 30);
    if (!compact) compact = FALLBACK;
    else if (!/^[a-z]/.test(compact)) compact = `app${compact}`;
    return { name, slug, scheme: compact, bundleIdentifier: `com.${compact}.app` };
}

type Json = Record<string, unknown>;

function asObject(value: unknown): Json {
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {};
}

/**
 * `app.json` with the identity set, or null when the file isn't an Expo config we can read.
 * Other settings are kept as they are.
 */
export function applyExpoIdentity(appJson: string, projectName: string): string | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(appJson);
    } catch {
        return null;
    }
    const root = asObject(parsed);
    if (!('expo' in root)) return null;
    const identity = expoAppIdentity(projectName);
    const expo = asObject(root.expo);
    expo.name = identity.name;
    expo.slug = identity.slug;
    expo.scheme = identity.scheme;
    expo.ios = { ...asObject(expo.ios), bundleIdentifier: identity.bundleIdentifier };
    expo.android = { ...asObject(expo.android), package: identity.bundleIdentifier };
    root.expo = expo;
    return `${JSON.stringify(root, null, 2)}\n`;
}
