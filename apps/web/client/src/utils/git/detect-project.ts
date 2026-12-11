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
