import { describe, expect, it } from 'bun:test';
import { ChatType } from '@onlook/models';
import {
    buildApplyImprovementsPrompt,
    ProposeImprovementsTool,
    ReviewDesignTool,
    WriteFileTool,
    type Improvement,
} from '../src/tools/classes';
import { getToolClassesFromType } from '../src/tools/toolset';

const item = (overrides: Partial<Improvement> = {}): Improvement => ({
    title: 'Make the main button stand out',
    page: '/',
    area: 'Hero',
    problem: 'Both buttons look the same, so visitors cannot tell which to press.',
    change: 'Make "Book a table" a filled brand button and "See menu" an outline button.',
    files: ['app/page.tsx'],
    impact: 'high',
    category: 'hierarchy',
    ...overrides,
});

describe('design review', () => {
    it('can look and suggest in Ask mode, without edit tools', () => {
        const ask = getToolClassesFromType(ChatType.ASK);
        expect(ask).toContain(ProposeImprovementsTool);
        expect(ask).toContain(ReviewDesignTool);
        expect(ask).not.toContain(WriteFileTool);
        expect(getToolClassesFromType(ChatType.EDIT)).toContain(ProposeImprovementsTool);
    });

    it('accepts a ranked list and rejects an empty or oversized one', () => {
        const ok = ProposeImprovementsTool.parameters.safeParse({ summary: 'Clear menu; weak hierarchy.', improvements: [item()] });
        expect(ok.success).toBe(true);
        expect(ProposeImprovementsTool.parameters.safeParse({ summary: 'x', improvements: [] }).success).toBe(false);
        expect(
            ProposeImprovementsTool.parameters.safeParse({ summary: 'x', improvements: Array.from({ length: 11 }, () => item()) }).success,
        ).toBe(false);
        expect(ProposeImprovementsTool.parameters.safeParse({ summary: 'x', improvements: [item({ impact: 'huge' as never })] }).success).toBe(false);
    });

    it('turns the chosen items into one edit request', () => {
        const prompt = buildApplyImprovementsPrompt([
            item(),
            item({ title: 'Bigger tap targets', page: '/menu', area: 'Nav', change: 'Make nav links at least 44px tall.', files: [] }),
        ]);
        expect(prompt).toContain('Change only what is listed');
        expect(prompt).toContain('1. Make the main button stand out (/, Hero): Make "Book a table"');
        expect(prompt).toContain('Files: app/page.tsx.');
        expect(prompt).toContain('2. Bigger tap targets (/menu, Nav): Make nav links at least 44px tall.');
        expect(prompt.split('\n').at(-1)).not.toContain('Files:');
    });
});
