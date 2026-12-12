/** What Lathe can open from a repository: a Next.js website or an Expo mobile app. */
export type ImportableKind = 'nextjs' | 'expo';

export type UnsupportedReason =
    /** No package.json at the top of the repository (not a JavaScript project, or a monorepo). */
    | 'no-package'
    /** React, but another framework (Vite, Create React App, Remix…). */
    | 'other-react'
    /** Not a React project at all. */
    | 'not-react';

export type ProjectDetection =
    | { supported: true; kind: ImportableKind; /** Lathe's style controls work best with Tailwind. */ hasTailwind: boolean }
    | { supported: false; reason: UnsupportedReason };

interface PackageJson {
    dependencies?: Record<string, unknown>;
    devDependencies?: Record<string, unknown>;
}

function parsePackageJson(text: string): PackageJson | null {
    try {
        const value: unknown = JSON.parse(text);
        return value && typeof value === 'object' && !Array.isArray(value) ? (value as PackageJson) : null;
    } catch {
        return null;
    }
}

/** Decide from the root package.json (its text, or null when the repo has none) whether Lathe can open the repo. */
export function detectProject(packageJsonText: string | null): ProjectDetection {
    const pkg = packageJsonText === null ? null : parsePackageJson(packageJsonText);
    if (!pkg) return { supported: false, reason: 'no-package' };

    const deps = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
    const hasTailwind = deps.has('tailwindcss') || deps.has('nativewind');
    // Expo first: an Expo app with web support may also list react-dom, never next.
    if (deps.has('expo')) return { supported: true, kind: 'expo', hasTailwind };
    if (deps.has('next')) return { supported: true, kind: 'nextjs', hasTailwind };
    if (deps.has('react')) return { supported: false, reason: 'other-react' };
    return { supported: false, reason: 'not-react' };
}

/** An app Lathe can open, and the folder it is in ('' for the top of the repository). */
export interface ImportableApp {
    path: string;
    kind: ImportableKind;
    hasTailwind: boolean;
}

/** How deep in a repository Lathe looks for apps (apps/web, packages/site/web…). */
const MAX_APP_DEPTH = 3;
const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;

/**
 * Whether a folder is one an app could be imported from: '' (the top) or up to three plain
 * folder names, none hidden, none `..`. Also guards what reaches the sandbox's shell.
 */
export function isAppFolder(path: string): boolean {
    if (path === '') return true;
    const segments = path.split('/');
    return (
        segments.length <= MAX_APP_DEPTH &&
        segments.every((segment) => SEGMENT.test(segment) && segment !== 'node_modules')
    );
}

/** The folder a package.json is in. */
export function packageFolder(packageJsonPath: string): string {
    return packageJsonPath === 'package.json' ? '' : packageJsonPath.replace(/\/package\.json$/, '');
}

/**
 * The package.json files worth reading in a repository's file list: in folders an app can be
 * imported from, top first, then shallower folders, then by name; at most `limit`.
 */
export function packageJsonPaths(treePaths: string[], limit = 25): string[] {
    return treePaths
        .filter((path) => (path === 'package.json' || path.endsWith('/package.json')) && isAppFolder(packageFolder(path)))
        .sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b))
        .slice(0, limit);
}

/** Apps Lathe can open among a repository's package.json files, in the order they were given. */
export function findImportableApps(packageJsons: { path: string; text: string }[]): ImportableApp[] {
    const apps: ImportableApp[] = [];
    for (const { path, text } of packageJsons) {
        const folder = packageFolder(path);
        if (!isAppFolder(folder)) continue;
        const detection = detectProject(text);
        if (detection.supported) apps.push({ path: folder, kind: detection.kind, hasTailwind: detection.hasTailwind });
    }
    return apps;
}
