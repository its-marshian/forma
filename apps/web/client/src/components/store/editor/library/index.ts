import { RouterType } from '@onlook/models';
import { brandify } from '@/utils/library/brand-map';
import { loadLibraryBlock, loadLibraryIndex } from '@/utils/library/load';
import { searchEntries } from '@/utils/library/search';
import { toJsx } from '@/utils/library/serialize';
import type { LibraryEntry, SectionNode } from '@/utils/library/types';
import { readBrandKitInfo } from '../code/brand-kit';
import type { EditorEngine } from '../engine';

export interface LibraryQuery {
    query?: string;
    group?: string;
    category?: string;
    limit?: number;
}

/** The ready-made pieces (sections, app screens, templates) the panel shows and the AI can use. */
export class LibraryManager {
    constructor(private editorEngine: EditorEngine) {}

    /** Mobile apps (Expo) can't use these: they are HTML and Tailwind for the web. */
    get isAvailable(): boolean {
        return this.editorEngine.activeSandbox.routerConfig?.type !== RouterType.EXPO;
    }

    async entries(): Promise<LibraryEntry[]> {
        return (await loadLibraryIndex()).entries;
    }

    async search({ query = '', group, category, limit = 8 }: LibraryQuery): Promise<LibraryEntry[]> {
        const entries = (await this.entries()).filter(
            (entry) => (!group || entry.group === group) && (!category || entry.category === category),
        );
        return searchEntries(entries, query).slice(0, Math.min(Math.max(limit, 1), 20));
    }

    async find(id: string): Promise<LibraryEntry | null> {
        return (await this.entries()).find((entry) => entry.id === id) ?? null;
    }

    /** The piece's element tree, in the site's brand tokens when it has a brand kit. */
    async getBlock(id: string): Promise<{ entry: LibraryEntry; node: SectionNode; branded: boolean } | null> {
        const entry = await this.find(id);
        if (!entry) return null;
        const node = await loadLibraryBlock(entry);
        if (!node) return null;
        const brand = await readBrandKitInfo(this.editorEngine);
        return { entry, node: brand ? brandify(node, false, brand.styled) : node, branded: brand !== null };
    }

    /** Where a piece comes from, for the credit line: "HyperUI (MIT license)". */
    async sourceLabel(entry: LibraryEntry): Promise<string> {
        const source = (await loadLibraryIndex()).sources.find((candidate) => candidate.id === entry.source);
        return source ? `${source.name} (${source.license} license)` : entry.source;
    }

    async getJsx(id: string): Promise<{ entry: LibraryEntry; jsx: string; branded: boolean } | null> {
        const block = await this.getBlock(id);
        return block ? { entry: block.entry, jsx: toJsx(block.node), branded: block.branded } : null;
    }
}
