import { aiUsageRecords } from '@onlook/db';
import { db } from '@onlook/db/src/client';
import type { ChatType } from '@onlook/models';
import type { LanguageModelUsage } from 'ai';

interface AiStreamResult {
    totalUsage: PromiseLike<LanguageModelUsage>;
    response: PromiseLike<{ modelId: string }>;
}

/**
 * Store the tokens a chat request used, once its stream has finished (all agent steps). Never
 * throws: a stopped or failed stream just records nothing, and metering must not break the chat.
 */
export async function recordAiUsage({
    stream,
    userId,
    projectId,
    traceId,
    chatType,
}: {
    stream: AiStreamResult;
    userId: string;
    projectId?: string;
    traceId: string;
    chatType: ChatType;
}): Promise<void> {
    try {
        const [usage, response] = await Promise.all([stream.totalUsage, stream.response]);
        await db.insert(aiUsageRecords).values({
            userId,
            projectId: projectId && /^[0-9a-f-]{36}$/i.test(projectId) ? projectId : null,
            traceId,
            chatType,
            model: response.modelId.slice(0, 128),
            inputTokens: usage.inputTokens ?? 0,
            outputTokens: usage.outputTokens ?? 0,
            cachedInputTokens: usage.cachedInputTokens ?? 0,
            reasoningTokens: usage.reasoningTokens ?? 0,
        });
    } catch (error) {
        console.error('Could not record AI usage', error);
    }
}
