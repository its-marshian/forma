import type { SectionNode } from '@/app/project/[id]/_components/library/sections';

export type { SectionNode };

/** A library piece, as listed in `public/library/index.json` (its markup loads on demand). */
export interface LibraryEntry {
    /** `source/group/category/number`, e.g. `hyperui/marketing/headers/1`. */
    id: string;
    source: string;
    /** `marketing`, `application`, `templates`, `neobrutalism`. */
    group: string;
    /** Folder name, e.g. `feature-grids`. */
    category: string;
    /** Readable category, e.g. `Feature grids`. */
    categoryLabel: string;
    /** What this one looks like, e.g. `Icon and links on the left, call to actions on the right`. */
    name: string;
    /** Extra search words. */
    tags: string[];
    /** The original used a script for its behaviour (tabs, galleries, charts): it needs wiring up. */
    needsScript: boolean;
}

export interface LibrarySource {
    id: string;
    name: string;
    url: string;
    license: string;
    copyright: string;
}

export interface LibraryIndex {
    version: 1;
    sources: LibrarySource[];
    /** Groups in display order. */
    groups: string[];
    entries: LibraryEntry[];
}

/** One category's markup: entry id to element tree. Loaded as `blocks/<source>-<group>-<category>.json`. */
export type LibraryBlocks = Record<string, SectionNode>;

export function blocksFile(entry: Pick<LibraryEntry, 'source' | 'group' | 'category'>): string {
    return `${entry.source}-${entry.group}-${entry.category}`;
}
