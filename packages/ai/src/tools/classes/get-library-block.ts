import { Icons } from '@onlook/ui/icons';
import type { EditorEngine } from '@onlook/web-client/src/components/store/editor/engine';
import { z } from 'zod';
import { ClientTool } from '../models/client';

/** Read one library piece as JSX, ready to adapt and write into a page. */
export class GetLibraryBlockTool extends ClientTool {
    static readonly toolName = 'get_library_block';
    static readonly description =
        'Read a ready-made library piece by id (from search_library) as JSX with Tailwind classes. Then write it into the page with your edit tools, adapted: replace the placeholder text, links and images with the real content, keep or drop parts to fit, and match the site. If the site has a brand kit the classes already use its tokens (bg-brand, text-ink, bg-surface, text-muted, rounded-brand, font-heading); otherwise they are plain Tailwind colours, so change them to the site\'s own. Needs Tailwind classes only: no new packages. Not for mobile (Expo) apps.';
    static readonly parameters = z.object({
        id: z.string().describe('The piece id from search_library, e.g. "hyperui/marketing/headers/1".'),
    });
    static readonly icon = Icons.Image;

    async handle(input: z.infer<typeof GetLibraryBlockTool.parameters>, editorEngine: EditorEngine): Promise<string> {
        const library = editorEngine.library;
        if (!library.isAvailable) {
            return 'The library has web pieces (HTML and Tailwind) and this is a mobile app. Build the screen with React Native components instead.';
        }
        const found = await library.getJsx(input.id);
        if (!found) {
            return `No library piece has the id "${input.id}". Use search_library to find ids.`;
        }
        const { entry, jsx, branded } = found;
        const source = await library.sourceLabel(entry);
        return [
            `Library piece "${entry.name}" (${entry.categoryLabel}, ${entry.group}) from ${source}.`,
            branded
                ? 'Colours and corners already use this site\'s brand tokens.'
                : 'Colours are plain Tailwind (gray, indigo…): change them to the site\'s own colours.',
            'Forms post to "#": use the project\'s form address. Images and logos are placeholders: replace them. Keep it accessible (labels, alt text, aria attributes already in it).',
            entry.needsScript
                ? 'Its original used a script for behaviour (tabs, toggles, menus, charts). Make this a client component and write that behaviour in React.'
                : 'It is static markup: add "use client" only if you add state.',
            'Adapt it, do not paste it unchanged.',
            '',
            '```tsx',
            jsx,
            '```',
        ].join('\n');
    }

    static getLabel(input?: Partial<z.infer<typeof GetLibraryBlockTool.parameters>>): string {
        return input?.id ? `Reading library piece ${input.id.split('/').slice(-2).join(' ')}` : 'Reading a library piece';
    }
}
