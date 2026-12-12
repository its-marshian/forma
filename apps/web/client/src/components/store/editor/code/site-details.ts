import { readSiteMetadata, writeSiteMetadata, type SiteMetadata } from '@/utils/site-metadata';
import type { EditorEngine } from '../engine';

/** Where Next.js app-router projects keep their root layout, most likely first. */
const LAYOUT_PATHS = ['app/layout.tsx', 'src/app/layout.tsx', 'app/layout.jsx', 'src/app/layout.jsx', 'app/layout.js'];

/** Next.js picks these up by name: `icon.*` is the favicon, `opengraph-image.*` the share image. */
export type SiteImageKind = 'icon' | 'share';
const IMAGE_BASE: Record<SiteImageKind, string> = { icon: 'icon', share: 'opengraph-image' };
const IMAGE_EXTENSIONS: Record<SiteImageKind, string[]> = {
    icon: ['png', 'svg', 'jpg', 'jpeg', 'ico'],
    share: ['png', 'jpg', 'jpeg', 'gif'],
};
/** Next.js refuses share images over 8 MB; icons should be tiny. */
export const SITE_IMAGE_MAX_BYTES: Record<SiteImageKind, number> = { icon: 1024 * 1024, share: 8 * 1024 * 1024 };

async function readText(editorEngine: EditorEngine, path: string): Promise<string | null> {
    try {
        const content = await editorEngine.fileSystem.readFile(path);
        return typeof content === 'string' ? content : null;
    } catch {
        return null;
    }
}

async function findLayout(editorEngine: EditorEngine): Promise<{ path: string; content: string } | null> {
    for (const path of LAYOUT_PATHS) {
        const content = await readText(editorEngine, path);
        if (content !== null) return { path, content };
    }
    return null;
}

const appDir = (layoutPath: string) => layoutPath.slice(0, layoutPath.lastIndexOf('/'));

/**
 * The site's title and description. `editable` is false when the layout sets them in a way only the
 * AI should change (or there is no layout).
 */
export async function readSiteDetails(editorEngine: EditorEngine): Promise<SiteMetadata & { editable: boolean }> {
    const layout = await findLayout(editorEngine);
    const metadata = layout ? readSiteMetadata(layout.content) : null;
    return metadata ? { ...metadata, editable: true } : { title: '', description: '', editable: false };
}

/** Saves the title and description as one undoable change. False when the AI has to do it. */
export async function writeSiteDetails(editorEngine: EditorEngine, metadata: SiteMetadata): Promise<boolean> {
    const layout = await findLayout(editorEngine);
    if (!layout) return false;
    const generated = writeSiteMetadata(layout.content, metadata);
    if (generated === null) return false;
    if (generated !== layout.content) {
        await editorEngine.history.push({
            type: 'write-code',
            diffs: [{ path: layout.path, original: layout.content, generated }],
        });
    }
    return true;
}

/** The current icon or share image, as something an <img> can show, or null. */
export async function readSiteImage(editorEngine: EditorEngine, kind: SiteImageKind): Promise<string | null> {
    const layout = await findLayout(editorEngine);
    if (!layout) return null;
    const names = IMAGE_EXTENSIONS[kind].map((ext) => `${IMAGE_BASE[kind]}.${ext}`);
    if (kind === 'icon') names.push('favicon.ico');
    for (const name of names) {
        try {
            const content = await editorEngine.fileSystem.readFile(`${appDir(layout.path)}/${name}`);
            const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
            if (!bytes?.length) continue;
            const type = name.endsWith('.svg') ? 'image/svg+xml' : name.endsWith('.ico') ? 'image/x-icon' : `image/${name.split('.').pop()}`;
            return URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type }));
        } catch {
            // Not there: try the next name.
        }
    }
    return null;
}

/**
 * Puts the picture where Next.js looks for it, replacing the old one (including the starter's
 * favicon.ico, which would otherwise compete with the new icon).
 */
export async function writeSiteImage(editorEngine: EditorEngine, kind: SiteImageKind, file: File): Promise<boolean> {
    const layout = await findLayout(editorEngine);
    if (!layout) return false;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!IMAGE_EXTENSIONS[kind].includes(ext)) return false;
    const dir = appDir(layout.path);
    const old = IMAGE_EXTENSIONS[kind].map((e) => `${dir}/${IMAGE_BASE[kind]}.${e}`);
    if (kind === 'icon') old.push(`${dir}/favicon.ico`);
    const target = `${dir}/${IMAGE_BASE[kind]}.${ext}`;
    for (const path of old) {
        if (path === target) continue;
        try {
            await editorEngine.fileSystem.deleteFile(path);
        } catch {
            // Wasn't there.
        }
    }
    await editorEngine.fileSystem.writeFile(target, new Uint8Array(await file.arrayBuffer()));
    return true;
}

export const siteImageAccept = (kind: SiteImageKind) => IMAGE_EXTENSIONS[kind].map((ext) => `.${ext}`).join(',');
