import { env } from '@/env';
import { api } from '@/trpc/server';
import { trackEvent } from '@/utils/analytics/server';
import { createRootAgentStream } from '@onlook/ai';
import { toDbMessage } from '@onlook/db';
import { ChatType, type ChatMessage, type ChatMetadata } from '@onlook/models';
import { type NextRequest } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { isJsonRequest, rejectNonJson } from '@/utils/security/csrf';
import { checkMessageLimit, decrementUsage, errorHandler, getSupabaseUser, incrementUsage, recordAiUsage } from './helpers';

export async function POST(req: NextRequest) {
    // A chat request spends the user's credits: never one another site or a preview page sent.
    if (!isJsonRequest(req)) return rejectNonJson();
    try {
        const user = await getSupabaseUser(req);
        if (!user) {
            return new Response(JSON.stringify({
                error: 'Unauthorized, no user found. Please login again.',
                code: 401
            }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        const usageCheckResult = await checkMessageLimit(req, await getTraceId(req));
        if (usageCheckResult.exceeded) {
            trackEvent({
                distinctId: user.id,
                event: 'message_limit_exceeded',
                properties: {
                    usage: usageCheckResult.usage,
                },
            });
            return new Response(JSON.stringify({
                error: 'Message limit exceeded. Please upgrade to a paid plan.',
                code: 402,
                usage: usageCheckResult.usage,
            }), {
                status: 402,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        return streamResponse(req, user.id);
    } catch (error: unknown) {
        console.error('Error in chat', error);
        return new Response(JSON.stringify({
            error: error instanceof Error ? error.message : String(error),
            code: 500,
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}

/** The id of the user message a request is for; follow-up requests after tool calls share it. */
async function getTraceId(req: NextRequest): Promise<string | undefined> {
    try {
        const { messages } = (await req.clone().json()) as { messages?: ChatMessage[] };
        return messages?.findLast((message) => message.role === 'user')?.id;
    } catch {
        return undefined;
    }
}

export const streamResponse = async (req: NextRequest, userId: string) => {
    const body = await req.json();
    const { messages, chatType, conversationId, projectId, isMobileApp } = body as {
        messages: ChatMessage[],
        chatType: ChatType,
        conversationId: string,
        projectId: string,
        isMobileApp?: boolean,
    };
    // The conversation must be one of the user's (checked again when messages are saved, but by
    // then the AI has run): `conversation.get` verifies access.
    const allowed = await api.chat.conversation
        .get({ conversationId })
        .then(() => true)
        .catch(() => false);
    if (!allowed) {
        return new Response(JSON.stringify({ error: 'Conversation not found', code: 404 }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' },
        });
    }
    // Updating the usage record and rate limit is done here to avoid
    // abuse in the case where a single user sends many concurrent requests.
    // If the call below fails, the user will not be penalized.
    let usageRecord: {
        usageRecordId: string | undefined;
        rateLimitId: string | undefined;
    } | null = null;

    try {
        const lastUserMessage = messages.findLast((message) => message.role === 'user');
        const traceId = lastUserMessage?.id ?? uuidv4();

        // Every user message counts once, whatever the mode (ask, edit, fix, or building a new project).
        usageRecord = await incrementUsage(req, traceId);
        const stream = createRootAgentStream({
            chatType,
            conversationId,
            projectId,
            userId,
            traceId,
            messages,
            formEndpoint: new URL(`/api/forms/${projectId}`, env.NEXT_PUBLIC_SITE_URL).toString(),
            isMobileApp: isMobileApp === true,
        });
        // Tokens per request, for measuring what users cost (runs when the stream finishes).
        void recordAiUsage({ stream, userId, projectId, traceId, chatType });
        return stream.toUIMessageStreamResponse<ChatMessage>(
            {
                originalMessages: messages,
                generateMessageId: () => uuidv4(),
                messageMetadata: ({ part }) => {
                    return {
                        createdAt: new Date(),
                        conversationId,
                        context: [],
                        checkpoints: [],
                        finishReason: part.type === 'finish-step' ? part.finishReason : undefined,
                        usage: part.type === 'finish-step' ? part.usage : undefined,
                    } satisfies ChatMetadata;
                },
                onFinish: async ({ messages: finalMessages }) => {
                    const messagesToStore = finalMessages
                        .filter(msg =>
                            (msg.role === 'user' || msg.role === 'assistant')
                        )
                        .map(msg => toDbMessage(msg, conversationId));

                    await api.chat.message.replaceConversationMessages({
                        conversationId,
                        messages: messagesToStore,
                    });
                },
                onError: errorHandler,
            }
        );
    } catch (error) {
        console.error('Error in streamResponse setup', error);
        // If there was an error setting up the stream and we incremented usage, revert it
        if (usageRecord) {
            await decrementUsage(req, usageRecord);
        }
        throw error;
    }
}
