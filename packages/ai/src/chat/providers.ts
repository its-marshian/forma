import {
    LLMProvider,
    MODEL_CAPABILITIES,
    MODEL_MAX_TOKENS,
    OPENROUTER_MODELS,
    type InitialModelPayload,
    type ModelConfig
} from '@onlook/models';
import { assertNever } from '@onlook/utility';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { LanguageModel } from 'ai';

export function initModel({
    provider: requestedProvider,
    model: requestedModel,
    reasoning = true,
}: InitialModelPayload): ModelConfig {
    let model: LanguageModel;
    let providerOptions: Record<string, any> | undefined;
    let headers: Record<string, string> | undefined;
    let maxOutputTokens: number = MODEL_MAX_TOKENS[requestedModel];

    switch (requestedProvider) {
        case LLMProvider.OPENROUTER:
            model = getOpenRouterProvider(requestedModel, reasoning);
            headers = {
                'HTTP-Referer': 'https://latheai.app',
                'X-Title': 'Lathe',
            };
            providerOptions = {
                openrouter: { transforms: ['middle-out'] },
            };
            const isAnthropic = requestedModel === OPENROUTER_MODELS.CLAUDE_4_5_SONNET || requestedModel === OPENROUTER_MODELS.CLAUDE_3_5_HAIKU;
            providerOptions = isAnthropic
                ? { ...providerOptions, anthropic: { cacheControl: { type: 'ephemeral' } } }
                : providerOptions;
            break;
        default:
            assertNever(requestedProvider);
    }

    return {
        model,
        providerOptions,
        headers,
        maxOutputTokens,
    };
}

/**
 * Free models on another host, tried by OpenRouter when the first fails (free endpoints have
 * outages: on 2026-12-09 the NVIDIA ones briefly answered every request with an auth error).
 * Muse Ember supports tools, JSON output and images, so it can stand in for any platform job.
 */
const FREE_FALLBACK_MODEL = 'meta/muse-ember-1.1:free';

export function fallbackModels(model: OPENROUTER_MODELS): string[] | undefined {
    return model.endsWith(':free') ? [model, FREE_FALLBACK_MODEL] : undefined;
}

function getOpenRouterProvider(model: OPENROUTER_MODELS, reasoning: boolean): LanguageModel {
    if (!process.env.OPENROUTER_API_KEY) {
        throw new Error('OPENROUTER_API_KEY must be set');
    }
    const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });
    // Only models that think can have thinking switched off.
    const thinksByDefault = MODEL_CAPABILITIES[model].reasoning;
    const models = fallbackModels(model);
    const extraBody = {
        ...(thinksByDefault && !reasoning ? { reasoning: { enabled: false } } : {}),
        ...(models ? { models } : {}),
    };
    return openrouter(model, Object.keys(extraBody).length > 0 ? { extraBody } : {});
}
