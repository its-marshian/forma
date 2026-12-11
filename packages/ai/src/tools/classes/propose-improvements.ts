import { Icons } from '@onlook/ui/icons';
import type { EditorEngine } from '@onlook/web-client/src/components/store/editor/engine';
import { z } from 'zod';
import { ClientTool } from '../models/client';

export const IMPROVEMENT_CATEGORIES = [
    'hierarchy',
    'typography',
    'spacing',
    'color',
    'accessibility',
    'navigation',
    'mobile',
    'content',
    'consistency',
] as const;

export const MAX_IMPROVEMENTS = 10;

const improvement = z.object({
    title: z.string().describe('Short name of the change, e.g. "Make the main button stand out".'),
    page: z.string().describe('Where: page path or screen name, e.g. "/" or "Settings screen".'),
    area: z.string().describe('Part of the page, e.g. "Hero", "Pricing cards", "Footer".'),
    problem: z.string().describe('What is wrong now and why it hurts visitors, in one plain sentence.'),
    change: z.string().describe('Exactly what to change, concrete enough to apply without asking, in one or two sentences.'),
    files: z.array(z.string()).describe('Files to change, from what you read.'),
    impact: z.enum(['high', 'medium', 'low']),
    category: z.enum(IMPROVEMENT_CATEGORIES),
});

export type Improvement = z.infer<typeof improvement>;

/**
 * The redesign audit's result: a ranked list of UI/UX improvements the person picks from. Nothing
 * is changed here; applying them is a normal edit (each one can be undone).
 */
export class ProposeImprovementsTool extends ClientTool {
    static readonly toolName = 'propose_improvements';
    static readonly description = `Show the user a ranked list of UI/UX improvements for their existing project, to choose which to apply. Use when they ask to review, audit, redesign or improve the design of their project. Before calling it:
1. Understand the project: list the files, read the root layout, the main pages or screens, shared components (header, footer, buttons, cards) and the styling (globals.css, Tailwind config, any brand kit or theme).
2. Look at it: call review_design for the main pages (desktop and phone). Here its advice to fix issues becomes items on your list; don't fix them yourself.
3. Judge it as a senior product designer: visual hierarchy and the primary action, type scale, spacing rhythm, colour and contrast, navigation, phone layout, accessibility (contrast, focus, tap targets, alt text), clear copy, and consistency of buttons, cards and inputs.
Keep the brand, content and features: improve the design, don't replace it. List at most ${MAX_IMPROVEMENTS}, most impactful first; each must be concrete and name its files. Don't change any file yourself. Call this tool once, then reply with one short sentence; the user picks what to apply.`;
    static readonly parameters = z.object({
        summary: z.string().describe('Two sentences: what works in the current design and what most holds it back.'),
        improvements: z.array(improvement).min(1).max(MAX_IMPROVEMENTS),
    });
    static readonly icon = Icons.MagicWand;

    async handle(_input: z.infer<typeof ProposeImprovementsTool.parameters>, _editorEngine: EditorEngine): Promise<string> {
        return 'Shown to the user as a checklist. Stop here: they choose which improvements to apply.';
    }

    static getLabel(input?: Partial<z.infer<typeof ProposeImprovementsTool.parameters>>): string {
        const count = input?.improvements?.length;
        return count ? `Suggested ${count} improvements` : 'Suggesting improvements';
    }
}

/** The message that applies the chosen improvements (sent as a normal edit). */
export function buildApplyImprovementsPrompt(chosen: Improvement[]): string {
    const lines = chosen.map(
        (item, index) =>
            `${index + 1}. ${item.title} (${item.page}, ${item.area}): ${item.change}${item.files.length ? ` Files: ${item.files.join(', ')}.` : ''}`,
    );
    return `Apply these improvements from the design review. Change only what is listed; keep the brand, content and behaviour. Then check the result with review_design once.\n\n${lines.join('\n')}`;
}
