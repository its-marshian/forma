import { describe, expect, it } from 'bun:test';
import { ChatType } from '@onlook/models';
import type { EditorEngine } from '@onlook/web-client/src/components/store/editor/engine';
import { GetLibraryBlockTool, SearchLibraryTool, WriteFileTool } from '../src/tools/classes';
import { getSystemPrompt } from '../src/prompt/provider';
import { getToolClassesFromType } from '../src/tools/toolset';

interface FakeEntry {
    id: string;
    name: string;
    category: string;
    categoryLabel: string;
    group: string;
    needsScript: boolean;
}

const entries: FakeEntry[] = [
    { id: 'hyperui/marketing/headers/1', name: 'Logo left, links right', category: 'headers', categoryLabel: 'Headers', group: 'marketing', needsScript: false },
    { id: 'hyperui/marketing/pricing/2', name: 'Three plans', category: 'pricing', categoryLabel: 'Pricing', group: 'marketing', needsScript: true },
];

const engine = (available = true): EditorEngine =>
    ({
        library: {
            isAvailable: available,
            entries: async () => entries,
            search: async ({ query = '' }: { query?: string }) => entries.filter((entry) => entry.category.includes(query) || entry.name.toLowerCase().includes(query)),
            sourceLabel: async () => 'HyperUI (MIT license)',
            getJsx: async (id: string) => {
                const entry = entries.find((candidate) => candidate.id === id);
                return entry ? { entry, jsx: '<header className="bg-surface" />', branded: true } : null;
            },
        },
    }) as unknown as EditorEngine;

describe('library tools', () => {
    it('are available in Ask mode (they only read)', () => {
        const ask = getToolClassesFromType(ChatType.ASK).map((tool) => tool.toolName);
        expect(ask).toContain(SearchLibraryTool.toolName);
        expect(ask).toContain(GetLibraryBlockTool.toolName);
        expect(ask).not.toContain(WriteFileTool.toolName);
        const edit = getToolClassesFromType(ChatType.EDIT).map((tool) => tool.toolName);
        expect(edit).toContain(SearchLibraryTool.toolName);
    });

    it('lists categories with no query, and results with ids otherwise', async () => {
        const tool = new SearchLibraryTool();
        const overview = await tool.handle({}, engine());
        expect(overview).toContain('marketing/headers: 1');
        expect(overview).toContain('marketing/pricing: 1');
        const found = await tool.handle({ query: 'pricing' }, engine());
        expect(found).toContain('hyperui/marketing/pricing/2');
        expect(found).toContain('needs code you write');
        expect(found).not.toContain('headers/1');
        expect(await tool.handle({ query: 'zzz' }, engine())).toContain('Nothing matched');
    });

    it('returns the JSX with guidance, and a clear message for unknown ids', async () => {
        const tool = new GetLibraryBlockTool();
        const text = await tool.handle({ id: 'hyperui/marketing/headers/1' }, engine());
        expect(text).toContain('<header className="bg-surface" />');
        expect(text).toContain('brand tokens');
        expect(text).toContain('HyperUI (MIT license)');
        expect(text).toContain('Adapt it');
        expect(await tool.handle({ id: 'nope' }, engine())).toContain('No library piece');
    });

    it('tell mobile projects the library is for the web', async () => {
        expect(await new SearchLibraryTool().handle({ query: 'x' }, engine(false))).toContain('mobile app');
        expect(await new GetLibraryBlockTool().handle({ id: 'x' }, engine(false))).toContain('mobile app');
    });

    it('the system prompt tells the AI to use the library and to adapt, not paste', () => {
        const prompt = getSystemPrompt();
        expect(prompt).toContain('search_library');
        expect(prompt).toContain('Never paste one in unchanged');
    });
});
