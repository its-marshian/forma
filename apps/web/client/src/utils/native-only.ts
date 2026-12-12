/**
 * React Native modules that don't work on the web, so the canvas (React Native Web) can't show
 * what they do: a map stays blank, a camera stays black, a call throws. Only modules that
 * break are listed; ones that quietly do nothing on the web (expo-haptics) are left out.
 * `expoGo: false` marks modules that also need a custom app build, so even Expo Go can't run them.
 */
export interface NativeOnlyModule {
    name: string;
    /** Matches the package and its sub-paths; a trailing "/" matches a whole scope. */
    match: string;
    expoGo: boolean;
}

export const NATIVE_ONLY_MODULES: NativeOnlyModule[] = [
    { name: 'react-native-maps', match: 'react-native-maps', expoGo: true },
    { name: 'react-native-webview', match: 'react-native-webview', expoGo: true },
    { name: 'expo-secure-store', match: 'expo-secure-store', expoGo: true },
    { name: 'expo-local-authentication', match: 'expo-local-authentication', expoGo: true },
    { name: 'expo-apple-authentication', match: 'expo-apple-authentication', expoGo: true },
    { name: 'expo-contacts', match: 'expo-contacts', expoGo: true },
    { name: 'expo-calendar', match: 'expo-calendar', expoGo: true },
    { name: 'expo-sms', match: 'expo-sms', expoGo: true },
    { name: 'expo-media-library', match: 'expo-media-library', expoGo: true },
    { name: 'expo-brightness', match: 'expo-brightness', expoGo: true },
    { name: 'expo-task-manager', match: 'expo-task-manager', expoGo: true },
    { name: 'expo-background-fetch', match: 'expo-background-fetch', expoGo: true },
    { name: 'expo-navigation-bar', match: 'expo-navigation-bar', expoGo: true },
    { name: 'react-native-vision-camera', match: 'react-native-vision-camera', expoGo: false },
    { name: 'react-native-ble-plx', match: 'react-native-ble-plx', expoGo: false },
    { name: 'react-native-nfc-manager', match: 'react-native-nfc-manager', expoGo: false },
    { name: 'react-native-health', match: 'react-native-health', expoGo: false },
    { name: 'react-native-iap', match: 'react-native-iap', expoGo: false },
    { name: 'Firebase (@react-native-firebase)', match: '@react-native-firebase/', expoGo: false },
];

export interface NativeOnlyUse {
    module: NativeOnlyModule;
    /** Files that import it, sorted. */
    files: string[];
}

/** `import … from 'x'`, `import 'x'`, `export … from 'x'`, `require('x')` and `import('x')`. */
const IMPORT_RE = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g;

function moduleFor(specifier: string): NativeOnlyModule | undefined {
    return NATIVE_ONLY_MODULES.find((m) =>
        m.match.endsWith('/')
            ? specifier.startsWith(m.match)
            : specifier === m.match || specifier.startsWith(`${m.match}/`),
    );
}

/** Which native-only modules these source files import, and where. */
export function findNativeOnlyImports(files: { path: string; content: string }[]): NativeOnlyUse[] {
    const uses = new Map<NativeOnlyModule, Set<string>>();
    for (const file of files) {
        for (const match of file.content.matchAll(IMPORT_RE)) {
            const module = match[1] ? moduleFor(match[1]) : undefined;
            if (!module) continue;
            const set = uses.get(module) ?? new Set<string>();
            set.add(file.path);
            uses.set(module, set);
        }
    }
    return NATIVE_ONLY_MODULES.filter((m) => uses.has(m)).map((module) => ({
        module,
        files: [...(uses.get(module) ?? [])].sort(),
    }));
}

/** App source files worth scanning (not dependencies or build output). */
export function isAppSourceFile(path: string): boolean {
    return (
        /\.(tsx?|jsx?)$/.test(path) &&
        !/(^|\/)(node_modules|\.expo|\.next|dist|build|ios|android)\//.test(path) &&
        !/\.(test|spec|d)\.[jt]sx?$/.test(path)
    );
}
