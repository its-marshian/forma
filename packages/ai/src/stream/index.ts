import { type ChatMessage } from '@onlook/models';
import { convertToModelMessages, type ModelMessage, type ToolUIPart } from 'ai';
import { getHydratedUserMessage, type HydrateMessageOptions } from '../prompt';
import { isReviewResult, ReviewDesignTool } from '../tools/classes/review-design';
import { allToolset } from '../tools/toolset';

export interface StreamMessageOptions {
    /** False for text-only models: images become a short note so the request doesn't fail. */
    images?: boolean;
}

export function convertToStreamMessages(
    messages: ChatMessage[],
    { images = true }: StreamMessageOptions = {},
): ModelMessage[] {
    const totalMessages = messages.length;
    const lastUserMessageIndex = messages.findLastIndex((message) => message.role === 'user');
    const lastAssistantMessageIndex = messages.findLastIndex(
        (message) => message.role === 'assistant',
    );

    const streamMessages = messages.map((message, index) => {
        const opt: HydrateMessageOptions = {
            totalMessages,
            currentMessageIndex: index,
            lastUserMessageIndex,
            lastAssistantMessageIndex,
        };
        return toStreamMessage(message, opt);
    });

    // The tool set lets tools shape what the model sees (review_design sends screenshots).
    const modelMessages = convertToModelMessages(dropOlderScreenshots(streamMessages), { tools: allToolset });
    return images ? modelMessages : withoutImages(modelMessages);
}

const IMAGE_NOTE = '[An image was attached here, but the current model cannot see images.]';
const SCREENSHOT_NOTE = '[Screenshot not shown: the current model cannot see images. Rely on the automatic checks above.]';

const isImage = (part: { type: string; mediaType?: string }) =>
    part.type === 'image' || (part.type === 'file' && !!part.mediaType?.startsWith('image/'));

/** Swap images for a note, in user messages and in tool results (design-review screenshots). */
export const withoutImages = (messages: ModelMessage[]): ModelMessage[] =>
    messages.map((message) => {
        if (message.role === 'user' && Array.isArray(message.content)) {
            return {
                ...message,
                content: message.content.map((part) => (isImage(part) ? { type: 'text' as const, text: IMAGE_NOTE } : part)),
            };
        }
        if (message.role === 'tool') {
            return {
                ...message,
                content: message.content.map((part) => {
                    if (part.type !== 'tool-result' || part.output.type !== 'content') return part;
                    return {
                        ...part,
                        output: {
                            ...part.output,
                            value: part.output.value.map((item) =>
                                item.type === 'media' ? { type: 'text' as const, text: SCREENSHOT_NOTE } : item,
                            ),
                        },
                    };
                }),
            };
        }
        return message;
    });

const REVIEW_PART_TYPE = `tool-${ReviewDesignTool.toolName}`;

/**
 * Only the latest design review keeps its screenshots: older ones would be resent with every
 * message and cost tokens for screens that have since changed.
 */
export const dropOlderScreenshots = (messages: ChatMessage[]): ChatMessage[] => {
    let latest: { message: number; part: number } | null = null;
    messages.forEach((message, messageIndex) => {
        message.parts?.forEach((part, partIndex) => {
            if (part.type === REVIEW_PART_TYPE) latest = { message: messageIndex, part: partIndex };
        });
    });
    const keep = latest as { message: number; part: number } | null;
    return messages.map((message, messageIndex) => {
        if (!message.parts?.some((part) => part.type === REVIEW_PART_TYPE)) return message;
        return {
            ...message,
            parts: message.parts.map((part, partIndex) => {
                if (part.type !== REVIEW_PART_TYPE) return part;
                if (keep && keep.message === messageIndex && keep.part === partIndex) return part;
                const toolPart = part as ToolUIPart;
                if (toolPart.state !== 'output-available' || !isReviewResult(toolPart.output)) return part;
                return {
                    ...toolPart,
                    output: {
                        ...toolPart.output,
                        screens: toolPart.output.screens.map((screen) => ({
                            ...screen,
                            screenshot: null,
                            note: 'Screenshot from an earlier review, removed.',
                        })),
                    },
                } as typeof part;
            }),
        };
    });
};

export const toStreamMessage = (message: ChatMessage, opt: HydrateMessageOptions): ChatMessage => {
    if (message.role === 'assistant') {
        return {
            ...message,
            parts: ensureToolCallResults(message.parts),
        };
    } else if (message.role === 'user') {
        const hydratedMessage = getHydratedUserMessage(
            message.id,
            message.parts,
            message.metadata?.context ?? [],
            opt,
        );
        return hydratedMessage;
    }
    return message;
};

export const extractTextFromParts = (parts: ChatMessage['parts']): string => {
    return parts
        ?.map((part) => {
            if (part.type === 'text') {
                return part.text;
            }
            return '';
        })
        .join('');
};

export const ensureToolCallResults = (parts: ChatMessage['parts']): ChatMessage['parts'] => {
    if (!parts) return parts;

    const toolResultIds = new Set<string>();

    // First pass: identify which tool calls already have results
    parts.forEach((part) => {
        if (part.type?.startsWith('tool-')) {
            const toolPart = part as ToolUIPart;
            if (toolPart.toolCallId && toolPart.state === 'output-available') {
                toolResultIds.add(toolPart.toolCallId);
            }
        }
    });

    // Second pass: update parts that need stub results
    return parts.map((part) => {
        if (part.type?.startsWith('tool-')) {
            const toolPart = part as ToolUIPart;
            if (
                toolPart.toolCallId &&
                (toolPart.state === 'input-available' || toolPart.state === 'input-streaming') &&
                !toolResultIds.has(toolPart.toolCallId)
            ) {
                // Update existing part to have stub result
                return {
                    ...toolPart,
                    state: 'output-available',
                    output: 'No tool result returned',
                };
            }
        }
        return part;
    });
};
