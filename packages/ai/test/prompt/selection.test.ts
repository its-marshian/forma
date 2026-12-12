import { describe, expect, it } from 'bun:test';
import { MessageContextType, type MessageContext } from '@onlook/models';
import { getHydratedUserMessage } from '../../src/prompt/provider';

const BRANCH = 'branch-1';
const file = { type: MessageContextType.FILE, path: 'app/page.tsx', content: '<a data-oid="b1">Book</a>', displayName: 'page.tsx', branchId: BRANCH };
const highlight = (oid?: string) => ({
    type: MessageContextType.HIGHLIGHT,
    path: 'app/page.tsx',
    start: 1,
    end: 1,
    oid,
    content: '<a data-oid="b1">Book</a>',
    displayName: 'a',
    branchId: BRANCH,
});

function promptFor(context: unknown[], isLatest = true): string {
    const message = getHydratedUserMessage(
        'u1',
        [{ type: 'text', text: 'make this green' }],
        context as MessageContext[],
        { totalMessages: 3, currentMessageIndex: isLatest ? 2 : 0, lastUserMessageIndex: 2, lastAssistantMessageIndex: 1 },
    );
    return message.parts.map((part) => (part.type === 'text' ? part.text : '')).join('');
}

describe('selected element', () => {
    it('names the selected element and adds the scope rules', () => {
        const prompt = promptFor([file, highlight('b1')]);
        expect(prompt).toContain('<selected-element oid="b1" name="a" lines="1-1" />');
        expect(prompt).toContain('<selected-element-rules>');
        expect(prompt).toContain('search_replace_edit_file');
    });

    it('adds no rules for a code selection without an element', () => {
        const prompt = promptFor([file, highlight()]);
        expect(prompt).not.toContain('<selected-element');
    });

    it('leaves the rules off earlier messages', () => {
        expect(promptFor([file, highlight('b1')], false)).not.toContain('<selected-element-rules>');
    });
});
