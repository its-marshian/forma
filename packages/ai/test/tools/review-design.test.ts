import { describe, expect, it } from 'bun:test';
import type { ChatMessage } from '@onlook/models';
import { dropOlderScreenshots } from '../../src/stream';
import {
    pickFrames,
    reviewToModelOutput,
    type ReviewDesignResult,
} from '../../src/tools/classes/review-design';

const result = (data: string): ReviewDesignResult => ({
    screens: [
        {
            page: '/',
            device: 'desktop',
            width: 1440,
            issues: [{ kind: 'lowContrast', oid: 'a1', tagName: 'p', text: 'Open daily', detail: 'Contrast 2.1:1' }],
            typeSizes: [14, 16, 48],
            screenshot: { mediaType: 'image/jpeg', data },
        },
        { page: '/', device: 'phone', width: 390, issues: [], typeSizes: [], screenshot: null, note: 'unavailable' },
    ],
    runtimeErrors: [],
    guidance: 'Fix things.',
});

describe('pickFrames', () => {
    const frames = [
        { id: 'a', width: 1440, page: '/' },
        { id: 'b', width: 390, page: '/' },
        { id: 'c', width: 1440, page: '/menu' },
        { id: 'd', width: 1024, page: '/about' },
        { id: 'e', width: 390, page: '/menu' },
    ];

    it('defaults to the widest desktop, one phone and a second page', () => {
        expect(pickFrames(frames).map((frame) => frame.id)).toEqual(['a', 'b', 'c']);
    });

    it('reviews the requested pages first', () => {
        expect(pickFrames(frames, ['/menu']).map((frame) => frame.id)).toEqual(['c', 'e']);
    });

    it('falls back to the default when no requested page is on the canvas', () => {
        expect(pickFrames(frames, ['/blog']).map((frame) => frame.id)).toEqual(['a', 'b', 'c']);
    });
});

describe('reviewToModelOutput', () => {
    it('sends findings as text and each screenshot as an image', () => {
        const output = reviewToModelOutput(result('AAAA'));
        expect(output.type).toBe('content');
        if (output.type !== 'content') return;
        const [findings, label, image] = output.value;
        expect(findings?.type === 'text' && findings.text).toContain('lowContrast');
        expect(findings?.type === 'text' && findings.text).not.toContain('AAAA');
        expect(label?.type === 'text' && label.text).toContain('/ on desktop');
        expect(image).toEqual({ type: 'media', data: 'AAAA', mediaType: 'image/jpeg' });
        expect(output.value).toHaveLength(3);
    });

    it('passes errors through as text', () => {
        expect(reviewToModelOutput('error handling tool call boom')).toEqual({
            type: 'text',
            value: 'error handling tool call boom',
        });
    });
});

describe('dropOlderScreenshots', () => {
    const review = (id: string, data: string) => ({
        type: 'tool-review_design',
        toolCallId: id,
        state: 'output-available',
        input: {},
        output: result(data),
    });
    const messages = [
        { id: 'm1', role: 'assistant', parts: [review('t1', 'OLD')] },
        { id: 'm2', role: 'user', parts: [{ type: 'text', text: 'more' }] },
        { id: 'm3', role: 'assistant', parts: [review('t2', 'NEW')] },
    ] as unknown as ChatMessage[];

    it('keeps only the latest review screenshots', () => {
        const [first, , last] = dropOlderScreenshots(messages);
        const shot = (message: ChatMessage | undefined) =>
            (message?.parts[0] as unknown as { output: ReviewDesignResult }).output.screens[0]?.screenshot;
        expect(shot(first)).toBeNull();
        expect(shot(last)?.data).toBe('NEW');
    });

    it('leaves the original messages untouched', () => {
        dropOlderScreenshots(messages);
        expect((messages[0]?.parts[0] as unknown as { output: ReviewDesignResult }).output.screens[0]?.screenshot?.data).toBe('OLD');
    });
});

describe('withoutImages', () => {
    it('swaps images for notes in user messages and tool results', async () => {
        const { withoutImages } = await import('../../src/stream');
        const [user, tool] = withoutImages([
            {
                role: 'user',
                content: [
                    { type: 'text', text: 'Make it like this' },
                    { type: 'image', image: 'AAAA' },
                    { type: 'file', data: 'BBBB', mediaType: 'image/png' },
                ],
            },
            {
                role: 'tool',
                content: [
                    {
                        type: 'tool-result',
                        toolCallId: 't1',
                        toolName: 'review_design',
                        output: {
                            type: 'content',
                            value: [
                                { type: 'text', text: 'findings' },
                                { type: 'media', data: 'CCCC', mediaType: 'image/jpeg' },
                            ],
                        },
                    },
                ],
            },
        ]);
        expect(JSON.stringify(user)).not.toMatch(/AAAA|BBBB/);
        expect(JSON.stringify(user)).toContain('cannot see images');
        expect(JSON.stringify(tool)).not.toContain('CCCC');
        expect(JSON.stringify(tool)).toContain('findings');
    });
});
