import { applyBrandKit, parseBrandKit, type BrandKit } from '@/utils/brand-kit';
import type { EditorEngine } from '../engine';

/** Where Next.js starters keep their global stylesheet, most likely first. */
const STYLESHEET_PATHS = ['app/globals.css', 'src/app/globals.css', 'styles/globals.css', 'src/styles/globals.css'];

async function findStylesheet(editorEngine: EditorEngine): Promise<{ path: string; content: string } | null> {
    for (const path of STYLESHEET_PATHS) {
        try {
            const content = await editorEngine.fileSystem.readFile(path);
            if (typeof content === 'string') return { path, content };
        } catch {
            // Not at this path: try the next one.
        }
    }
    return null;
}

/** The site's brand kit, or null when it has none (or no global stylesheet). */
export async function readBrandKit(editorEngine: EditorEngine): Promise<BrandKit | null> {
    return (await readBrandKitInfo(editorEngine))?.kit ?? null;
}

/** The kit, and whether its stylesheet already defines the style tokens (kits from before styles don't). */
export async function readBrandKitInfo(editorEngine: EditorEngine): Promise<{ kit: BrandKit; styled: boolean } | null> {
    const sheet = await findStylesheet(editorEngine);
    const kit = sheet ? parseBrandKit(sheet.content) : null;
    return sheet && kit ? { kit, styled: sheet.content.includes('--border-brand:') } : null;
}

/**
 * Writes the kit into the global stylesheet as one undoable change. Returns false when the site
 * has no global stylesheet to hold it.
 */
export async function writeBrandKit(editorEngine: EditorEngine, kit: BrandKit): Promise<boolean> {
    const sheet = await findStylesheet(editorEngine);
    if (!sheet) return false;
    const generated = applyBrandKit(sheet.content, kit);
    if (generated === sheet.content) return true;
    await editorEngine.history.push({
        type: 'write-code',
        diffs: [{ path: sheet.path, original: sheet.content, generated }],
    });
    return true;
}
