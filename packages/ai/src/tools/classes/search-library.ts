import { Icons } from '@onlook/ui/icons';
import type { EditorEngine } from '@onlook/web-client/src/components/store/editor/engine';
import { z } from 'zod';
import { ClientTool } from '../models/client';

export const LIBRARY_GROUPS = ['marketing', 'application', 'templates', 'neobrutalism'] as const;

const GROUP_HELP: Record<(typeof LIBRARY_GROUPS)[number], string> = {
    marketing: 'website sections: headers, heroes, features, pricing, FAQs, testimonials, footers…',
    application: 'app screens and UI: sidebars, tables, forms, modals, stats, empty states…',
    templates: 'whole pages: landing page, dashboard, storefront, portfolio…',
    neobrutalism: 'bold, thick-bordered styling for buttons, cards and inputs',
};

/** Browse the ready-made pieces (sections, app screens, page templates) so the AI builds from them instead of from scratch. */
export class SearchLibraryTool extends ClientTool {
    static readonly toolName = 'search_library';
    static readonly description = `Search the library of ready-made, professionally designed pieces for websites and web apps, instead of designing a section from scratch. Use it BEFORE building any section, page or UI block (header, hero, features, pricing, FAQ, testimonials, contact form, footer, dashboard sidebar, table, modal…). Returns ids with short descriptions; read one with get_library_block. Groups: ${LIBRARY_GROUPS.map((group) => `${group} (${GROUP_HELP[group]})`).join('; ')}. Search by what the person needs ("pricing", "navbar", "team", "faq") or what it looks like ("three columns with icons"). Not for mobile (Expo) apps. Pick pieces whose structure fits the content, vary the layouts across a page, and never paste one unchanged: adapt it to the site.`;
    static readonly parameters = z.object({
        query: z.string().optional().describe('Words to look for, e.g. "pricing", "hero with image", "sidebar". Leave empty to list the categories.'),
        group: z.enum(LIBRARY_GROUPS).optional().describe('Narrow to one group.'),
        category: z.string().optional().describe('Narrow to one category folder, e.g. "headers", "feature-grids", "faqs".'),
        limit: z.number().int().min(1).max(20).optional().describe('How many to return (default 8).'),
    });
    static readonly icon = Icons.Image;

    async handle(input: z.infer<typeof SearchLibraryTool.parameters>, editorEngine: EditorEngine): Promise<string> {
        const library = editorEngine.library;
        if (!library.isAvailable) {
            return 'The library has web pieces (HTML and Tailwind) and this is a mobile app. Build the screen with React Native components instead.';
        }
        const entries = await library.entries();
        if (!input.query && !input.category && !input.group) {
            const counts = new Map<string, { group: string; label: string; count: number }>();
            for (const entry of entries) {
                const key = `${entry.group}/${entry.category}`;
                counts.set(key, { group: entry.group, label: entry.categoryLabel, count: (counts.get(key)?.count ?? 0) + 1 });
            }
            return [
                'Categories (group/category: how many). Search with a query, or narrow with group and category:',
                ...[...counts].map(([key, value]) => `- ${key}: ${value.count} (${value.label})`),
            ].join('\n');
        }
        const found = await library.search(input);
        if (found.length === 0) {
            return 'Nothing matched. Try one everyday word (e.g. "pricing", "footer", "team"), or search with no query to see the categories.';
        }
        return [
            `${found.length} found. Read one with get_library_block using its id:`,
            ...found.map(
                (entry) =>
                    `- ${entry.id}: ${entry.name} [${entry.categoryLabel}, ${entry.group}]${entry.needsScript ? ' (its behaviour needs code you write)' : ''}`,
            ),
        ].join('\n');
    }

    static getLabel(input?: Partial<z.infer<typeof SearchLibraryTool.parameters>>): string {
        return input?.query ? `Searching the library for ${input.query}` : 'Browsing the library';
    }
}
