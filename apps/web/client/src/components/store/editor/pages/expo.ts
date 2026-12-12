import type { FileEntry } from '@onlook/file-system';
import type { PageNode } from '@onlook/models';
import { nanoid } from 'nanoid';

/**
 * Expo Router: every file under `app/` (or `src/app/`) is a screen, routed by its path.
 * `index` is the folder's own route, `(group)` folders don't appear in the URL, and files starting
 * with `_` (layouts) or `+` (`+html`, `+not-found`, API routes) are not screens.
 * https://docs.expo.dev/router/basics/notation/
 */

/** The parts of the sandbox these helpers use (SandboxManager has them all). */
export interface ExpoSandbox {
    readDir(dir: string): Promise<FileEntry[]>;
    writeFile(path: string, content: string): Promise<boolean | void>;
    rename(oldPath: string, newPath: string): Promise<boolean | void>;
    copyFile(path: string, targetPath: string): Promise<boolean | void>;
    deleteFile(path: string): Promise<boolean | void>;
    deleteDirectory(path: string): Promise<boolean | void>;
}

export interface ExpoScreen {
    /** URL path, e.g. `/`, `/about`, `/blog/[slug]`. */
    route: string;
    /** File path relative to the router folder, e.g. `(tabs)/index.tsx`. */
    file: string;
}

const SCREEN_EXTENSIONS = /\.(tsx|ts|jsx|js)$/;
const PLATFORM_SUFFIX = /\.(web|native|ios|android)$/;
const ROOT_PAGE_NAME = 'Home';

const isGroup = (segment: string) => segment.startsWith('(') && segment.endsWith(')');

/** The route of a screen file (relative to the router folder), or null if it isn't a screen. */
export function expoRouteOf(file: string): string | null {
    const parts = file.replace(/\\/g, '/').split('/').filter(Boolean);
    const fileName = parts.pop();
    if (!fileName || !SCREEN_EXTENSIONS.test(fileName)) return null;
    if (parts.some((dir) => dir.startsWith('_') || dir.startsWith('+') || dir === 'node_modules')) return null;
    const stem = fileName.replace(SCREEN_EXTENSIONS, '').replace(PLATFORM_SUFFIX, '');
    // `_layout`, `+html`, `+not-found`, `users+api` (API routes) are not screens.
    if (stem.startsWith('_') || stem.includes('+') || stem.includes('.')) return null;
    const segments = [...parts.filter((dir) => !isGroup(dir)), ...(stem === 'index' ? [] : [stem])];
    return '/' + segments.join('/');
}

/** Screens from a list of files; a route defined twice (e.g. `about.tsx` + `about.web.tsx`) keeps the plain file. */
export function expoScreensFromFiles(files: string[]): ExpoScreen[] {
    const byRoute = new Map<string, string>();
    for (const file of files) {
        const route = expoRouteOf(file);
        if (!route) continue;
        const existing = byRoute.get(route);
        const isPlatformFile = PLATFORM_SUFFIX.test(file.replace(SCREEN_EXTENSIONS, ''));
        if (!existing || (!isPlatformFile && PLATFORM_SUFFIX.test(existing.replace(SCREEN_EXTENSIONS, '')))) {
            byRoute.set(route, file);
        }
    }
    return [...byRoute.entries()].map(([route, file]) => ({ route, file })).sort((a, b) => a.route.localeCompare(b.route));
}

/** The same tree shape as the App Router scan: everything under Home, folders without a screen as containers. */
export function buildExpoPageTree(screens: ExpoScreen[]): PageNode[] {
    const nodes = new Map<string, PageNode>();
    const top: PageNode[] = [];
    const routes = new Set(screens.map((s) => s.route));

    const nameOf = (route: string) => (route === '/' ? ROOT_PAGE_NAME : route.split('/').pop() ?? route);

    const ensure = (route: string): PageNode => {
        const existing = nodes.get(route);
        if (existing) return existing;
        const node: PageNode = {
            id: nanoid(),
            name: nameOf(route),
            path: route,
            children: [],
            isActive: false,
            isRoot: route === '/',
            metadata: {},
        };
        nodes.set(route, node);
        if (route === '/') {
            top.push(node);
            return node;
        }
        const parentRoute = route.slice(0, route.lastIndexOf('/')) || '/';
        if (parentRoute === '/' && !routes.has('/')) {
            top.push(node);
        } else {
            ensure(parentRoute).children?.push(node);
        }
        return node;
    };

    // Parents first, so Home exists before the screens under it.
    for (const screen of [...screens].sort((a, b) => a.route.split('/').length - b.route.split('/').length)) {
        ensure(screen.route);
    }
    return top;
}

export async function listExpoScreens(sandbox: ExpoSandbox, basePath: string): Promise<ExpoScreen[]> {
    const files: string[] = [];
    const walk = async (dir: string, relative: string) => {
        let entries: FileEntry[];
        try {
            entries = await sandbox.readDir(dir);
        } catch (error) {
            console.error(`Error reading directory ${dir}:`, error);
            return;
        }
        await Promise.all(
            entries.map(async (entry) => {
                const rel = relative ? `${relative}/${entry.name}` : entry.name;
                if (entry.isDirectory) {
                    if (entry.name === 'node_modules' || entry.name.startsWith('.')) return;
                    await walk(`${dir}/${entry.name}`, rel);
                } else {
                    files.push(rel);
                }
            }),
        );
    };
    await walk(basePath, '');
    return expoScreensFromFiles(files);
}

const NEW_SCREEN_CONTENT = `import { Text, View } from 'react-native';

export default function Screen() {
    return (
        <View className="flex-1 items-center justify-center bg-white p-6">
            <Text className="text-3xl font-semibold text-slate-900">This is a blank screen</Text>
        </View>
    );
}
`;

const trimSlashes = (path: string) => path.replace(/\/+/g, '/').replace(/^\/|\/$/g, '');
const join = (...parts: string[]) => parts.filter(Boolean).join('/').replace(/\/+/g, '/');
const dirOf = (file: string) => file.split('/').slice(0, -1).join('/');
const extensionOf = (file: string) => file.match(/(\.(web|native|ios|android))?\.(tsx|ts|jsx|js)$/)?.[0] ?? '.tsx';

function findScreen(screens: ExpoScreen[], route: string): ExpoScreen {
    const wanted = '/' + trimSlashes(route);
    const screen = screens.find((s) => s.route === wanted);
    if (!screen) throw new Error('Selected page not found');
    return screen;
}

/** The folder holding the screens under a route, when there is one (`blog/` for `/blog`). */
function childFolderOf(screen: ExpoScreen): string | null {
    const dir = dirOf(screen.file);
    if (screen.file.split('/').pop()?.startsWith('index.')) return dir || null;
    const stem = screen.file.split('/').pop()?.replace(SCREEN_EXTENSIONS, '').replace(PLATFORM_SUFFIX, '');
    return stem ? join(dir, stem) : null;
}

const isIndexFile = (file: string) => file.split('/').pop()?.startsWith('index.') ?? false;

export async function createExpoScreen(sandbox: ExpoSandbox, basePath: string, route: string): Promise<void> {
    const path = trimSlashes(route);
    if (!/^[a-zA-Z0-9\-_[\]/]+$/.test(path)) {
        throw new Error('Page path contains invalid characters');
    }
    const screens = await listExpoScreens(sandbox, basePath);
    if (screens.some((s) => s.route === '/' + path)) {
        throw new Error('Page already exists at this path');
    }
    await sandbox.writeFile(join(basePath, `${path}.tsx`), NEW_SCREEN_CONTENT);
}

export async function deleteExpoScreen(sandbox: ExpoSandbox, basePath: string, route: string, isDir: boolean): Promise<void> {
    const screens = await listExpoScreens(sandbox, basePath);
    const screen = findScreen(screens, route);
    if (screen.route === '/') throw new Error('Cannot delete root page');

    const folder = childFolderOf(screen);
    if (isDir && folder && screens.some((s) => s.route.startsWith(screen.route + '/'))) {
        // The screen and everything under it.
        if (!isIndexFile(screen.file)) await sandbox.deleteFile(join(basePath, screen.file));
        await sandbox.deleteDirectory(join(basePath, folder));
        return;
    }
    await sandbox.deleteFile(join(basePath, screen.file));
}

export async function renameExpoScreen(sandbox: ExpoSandbox, basePath: string, route: string, newName: string): Promise<void> {
    if (!/^[a-zA-Z0-9\-_[\]]+$/.test(newName)) {
        throw new Error('Page name contains invalid characters');
    }
    const screens = await listExpoScreens(sandbox, basePath);
    const screen = findScreen(screens, route);
    if (screen.route === '/') throw new Error('Cannot rename root page');

    const newRoute = screen.route.slice(0, screen.route.lastIndexOf('/') + 1) + newName;
    if (screens.some((s) => s.route === newRoute)) {
        throw new Error(`Target path already exists: ${newRoute}`);
    }

    if (isIndexFile(screen.file)) {
        // `about/index.tsx`: the folder is the route.
        const folder = dirOf(screen.file);
        if (isGroup(folder.split('/').pop() ?? '')) {
            throw new Error('This page is inside a route group; rename it in code');
        }
        await sandbox.rename(join(basePath, folder), join(basePath, dirOf(folder), newName));
        return;
    }
    const folder = childFolderOf(screen);
    await sandbox.rename(join(basePath, screen.file), join(basePath, dirOf(screen.file), newName + extensionOf(screen.file)));
    // Screens under it (`about.tsx` + `about/team.tsx`) move with it.
    if (folder && screens.some((s) => s.route.startsWith(screen.route + '/'))) {
        await sandbox.rename(join(basePath, folder), join(basePath, dirOf(folder), newName));
    }
}

export async function duplicateExpoScreen(
    sandbox: ExpoSandbox,
    basePath: string,
    route: string,
    targetName: string,
): Promise<void> {
    const screens = await listExpoScreens(sandbox, basePath);
    const screen = findScreen(screens, route);
    const parentRoute = screen.route === '/' ? '' : screen.route.slice(0, screen.route.lastIndexOf('/'));
    const base = trimSlashes(targetName).split('/').pop()?.replace(/-copy(-\d+)?$/, '') || 'screen';

    const taken = new Set(screens.map((s) => s.route));
    let name = screen.route === '/' ? 'landing-page-copy' : `${base}-copy`;
    for (let i = 1; taken.has(`${parentRoute}/${name}`); i++) {
        if (i > 100) throw new Error(`Unable to find available name for ${base}`);
        name = screen.route === '/' ? `landing-page-copy-${i}` : `${base}-copy-${i}`;
    }
    // Next to the original, so it shares its layout and group. `about/index.tsx` is copied to
    // `about-copy.tsx` beside the `about` folder; the home screen stays in its own folder.
    const folder =
        isIndexFile(screen.file) && screen.route !== '/' ? dirOf(dirOf(screen.file)) : dirOf(screen.file);
    const targetFile = join(folder, name + extensionOf(screen.file));
    await sandbox.copyFile(join(basePath, screen.file), join(basePath, targetFile));
}
