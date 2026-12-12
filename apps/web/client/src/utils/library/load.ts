import { blocksFile, type LibraryBlocks, type LibraryEntry, type LibraryIndex, type SectionNode } from './types';

type Fetcher = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

const BASE = '/library';
let indexRequest: Promise<LibraryIndex> | null = null;
const blockRequests = new Map<string, Promise<LibraryBlocks>>();

/** The catalog's list of pieces; fetched once. */
export function loadLibraryIndex(fetcher: Fetcher = fetch): Promise<LibraryIndex> {
    indexRequest ??= fetcher(`${BASE}/index.json`)
        .then(async (response) => {
            if (!response.ok) throw new Error('The library could not be loaded');
            return (await response.json()) as LibraryIndex;
        })
        .catch((error: unknown) => {
            indexRequest = null; // try again next time
            throw error;
        });
    return indexRequest;
}

/** One piece's element tree; its whole category is fetched once and kept. */
export async function loadLibraryBlock(entry: LibraryEntry, fetcher: Fetcher = fetch): Promise<SectionNode | null> {
    const file = blocksFile(entry);
    let request = blockRequests.get(file);
    if (!request) {
        request = fetcher(`${BASE}/blocks/${file}.json`)
            .then(async (response) => {
                if (!response.ok) throw new Error('This piece could not be loaded');
                return (await response.json()) as LibraryBlocks;
            })
            .catch((error: unknown) => {
                blockRequests.delete(file);
                throw error;
            });
        blockRequests.set(file, request);
    }
    return (await request)[entry.id] ?? null;
}

/** Each library's previews need the utilities its pieces use. */
export const previewStylesheet = (source: string) => `${BASE}/${source === 'hyperui' ? 'preview' : `preview-${source}`}.css`;
