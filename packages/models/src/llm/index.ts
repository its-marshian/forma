import type { LanguageModel } from 'ai';

export enum LLMProvider {
    OPENROUTER = 'openrouter',
}

export enum OPENROUTER_MODELS {
    // Generate object does not work for Anthropic models https://github.com/OpenRouterTeam/ai-sdk-provider/issues/165
    CLAUDE_4_5_SONNET = 'anthropic/claude-sonnet-4.5',
    CLAUDE_3_5_HAIKU = 'anthropic/claude-3.5-haiku',
    OPEN_AI_GPT_5 = 'openai/gpt-5',
    OPEN_AI_GPT_5_MINI = 'openai/gpt-5-mini',
    OPEN_AI_GPT_5_NANO = 'openai/gpt-5-nano',
    /** Free on OpenRouter. Strong tool use; text only, no structured output. */
    NEMOTRON_3_ULTRA_FREE = 'nvidia/nemotron-3-ultra-550b-a55b:free',
    /** Free on OpenRouter. Sees images and supports structured output. */
    NEMOTRON_3_5_SUPER_VL_FREE = 'nvidia/nemotron-3.5-super-vl:free',
}

/**
 * Which model does what across Lathe. Change models here only.
 *
 * Until launch everything runs on NVIDIA's free Nemotron models via OpenRouter; after launch
 * `agent` moves to a stronger paid model. Free models are rate-limited and their providers may
 * log prompts, so this must change before paying customers' work goes through it.
 */
export const PLATFORM_MODELS = {
    /** The chat agent: builds, edits and answers questions with tools. */
    agent: OPENROUTER_MODELS.NEMOTRON_3_ULTRA_FREE,
    /** Small jobs that must return JSON (suggestions, repairing a malformed tool call). */
    structured: OPENROUTER_MODELS.NEMOTRON_3_5_SUPER_VL_FREE,
    /** Short text jobs (chat titles, project names). */
    quick: OPENROUTER_MODELS.NEMOTRON_3_5_SUPER_VL_FREE,
} as const;

export interface ModelCapabilities {
    /** Can read images (attached references, design-review screenshots). */
    images: boolean;
    /**
     * Thinks before answering. Small jobs with tight token limits must switch this off, or the
     * thinking uses up the limit and the answer comes back empty.
     */
    reasoning: boolean;
}

export const MODEL_CAPABILITIES: Record<OPENROUTER_MODELS, ModelCapabilities> = {
    [OPENROUTER_MODELS.CLAUDE_4_5_SONNET]: { images: true, reasoning: false },
    [OPENROUTER_MODELS.CLAUDE_3_5_HAIKU]: { images: true, reasoning: false },
    [OPENROUTER_MODELS.OPEN_AI_GPT_5]: { images: true, reasoning: true },
    [OPENROUTER_MODELS.OPEN_AI_GPT_5_MINI]: { images: true, reasoning: true },
    [OPENROUTER_MODELS.OPEN_AI_GPT_5_NANO]: { images: true, reasoning: true },
    [OPENROUTER_MODELS.NEMOTRON_3_ULTRA_FREE]: { images: false, reasoning: true },
    [OPENROUTER_MODELS.NEMOTRON_3_5_SUPER_VL_FREE]: { images: true, reasoning: true },
};

interface ModelMapping {
    [LLMProvider.OPENROUTER]: OPENROUTER_MODELS;
}

export type InitialModelPayload = {
    [K in keyof ModelMapping]: {
        provider: K;
        model: ModelMapping[K];
        /** Turn off thinking for small, tightly limited jobs (titles, names, short JSON). */
        reasoning?: boolean;
    };
}[keyof ModelMapping];

export type ModelConfig = {
    model: LanguageModel;
    providerOptions?: Record<string, any>;
    headers?: Record<string, string>;
    maxOutputTokens: number;
};

export const MODEL_MAX_TOKENS = {
    [OPENROUTER_MODELS.CLAUDE_4_5_SONNET]: 200000,
    [OPENROUTER_MODELS.CLAUDE_3_5_HAIKU]: 200000,
    [OPENROUTER_MODELS.OPEN_AI_GPT_5_NANO]: 400000,
    [OPENROUTER_MODELS.OPEN_AI_GPT_5_MINI]: 400000,
    [OPENROUTER_MODELS.OPEN_AI_GPT_5]: 400000,
    [OPENROUTER_MODELS.NEMOTRON_3_ULTRA_FREE]: 262144,
    [OPENROUTER_MODELS.NEMOTRON_3_5_SUPER_VL_FREE]: 262144,
} as const;
