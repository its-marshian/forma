import { describe, expect, it } from 'bun:test';
import { OPENROUTER_MODELS, PLATFORM_MODELS } from '@onlook/models';
import { fallbackModels } from '../../src/chat/providers';

describe('fallbackModels', () => {
    it('gives every free platform model a fallback on another host', () => {
        for (const model of Object.values(PLATFORM_MODELS)) {
            const models = fallbackModels(model);
            expect(models?.[0]).toBe(model);
            expect(models?.[1]?.split('/')[0]).not.toBe(model.split('/')[0]);
        }
    });

    it('leaves paid models alone', () => {
        expect(fallbackModels(OPENROUTER_MODELS.CLAUDE_4_5_SONNET)).toBeUndefined();
    });
});
