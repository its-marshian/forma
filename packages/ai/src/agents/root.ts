import type { ToolCall } from '@ai-sdk/provider-utils';
import { ChatType, LLMProvider, MODEL_CAPABILITIES, PLATFORM_MODELS, type ChatMessage, type ModelConfig } from '@onlook/models';
import { NoSuchToolError, generateObject, smoothStream, stepCountIs, streamText, type ToolSet } from 'ai';
import { convertToStreamMessages, getAskModeSystemPrompt, getContactFormPrompt, getCreateMobileAppSystemPrompt, getCreatePageSystemPrompt, getMobileAppPrompt, getSystemPrompt, getToolSetFromType, initModel } from '../index';

export const createRootAgentStream = ({
    chatType,
    conversationId,
    projectId,
    userId,
    traceId,
    messages,
    formEndpoint,
    isMobileApp = false,
}: {
    chatType: ChatType;
    conversationId: string;
    projectId: string;
    userId: string;
    traceId: string;
    messages: ChatMessage[];
    /** Where this project's forms post, so they email the owner. Asking doesn't build, so it gets none. */
    formEndpoint?: string;
    /** An Expo (React Native) project: build screens with native components instead of a website. */
    isMobileApp?: boolean;
}) => {
    const modelConfig = getModelFromType(chatType);
    const systemPrompt = isMobileApp
        ? getMobileSystemPromptFromType(chatType)
        : getSystemPromptFromType(chatType) +
          (formEndpoint && chatType !== ChatType.ASK ? getContactFormPrompt(formEndpoint) : '');
    const toolSet = getToolSetFromType(chatType);
    return streamText({
        providerOptions: modelConfig.providerOptions,
        messages: convertToStreamMessages(messages, { images: MODEL_CAPABILITIES[PLATFORM_MODELS.agent].images }),
        model: modelConfig.model,
        system: systemPrompt,
        tools: toolSet,
        headers: modelConfig.headers,
        stopWhen: stepCountIs(20),
        experimental_repairToolCall: repairToolCall,
        experimental_transform: smoothStream(),
        experimental_telemetry: {
            isEnabled: true,
            metadata: {
                conversationId,
                projectId,
                userId,
                chatType: chatType,
                tags: ['chat'],
                langfuseTraceId: traceId,
                sessionId: conversationId,
            },
        },
    });
}

const getSystemPromptFromType = (chatType: ChatType): string => {
    switch (chatType) {
        case ChatType.CREATE:
            return getCreatePageSystemPrompt();
        case ChatType.ASK:
            return getAskModeSystemPrompt();
        case ChatType.EDIT:
        default:
            return getSystemPrompt();
    }
}

const getMobileSystemPromptFromType = (chatType: ChatType): string => {
    switch (chatType) {
        case ChatType.CREATE:
            return getCreateMobileAppSystemPrompt();
        case ChatType.ASK:
            return getAskModeSystemPrompt() + getMobileAppPrompt();
        case ChatType.EDIT:
        default:
            return getSystemPrompt() + getMobileAppPrompt();
    }
}

const getModelFromType = (chatType: ChatType): ModelConfig => {
    switch (chatType) {
        // Every chat type uses the platform agent model for now (see PLATFORM_MODELS).
        case ChatType.CREATE:
        case ChatType.FIX:
        case ChatType.ASK:
        case ChatType.EDIT:
        default:
            return initModel({
                provider: LLMProvider.OPENROUTER,
                model: PLATFORM_MODELS.agent,
            });
    }
}

export const repairToolCall = async ({ toolCall, tools, error }: { toolCall: ToolCall<string, unknown>, tools: ToolSet, error: Error }) => {
    if (NoSuchToolError.isInstance(error)) {
        throw new Error(
            `Tool "${toolCall.toolName}" not found. Available tools: ${Object.keys(tools).join(', ')}`,
        );
    }
    const tool = tools[toolCall.toolName];
    if (!tool?.inputSchema) {
        throw new Error(`Tool "${toolCall.toolName}" has no input schema`);
    }

    console.warn(
        `Invalid parameter for tool ${toolCall.toolName} with args ${JSON.stringify(toolCall.input)}, attempting to fix`,
    );

    const { model } = initModel({
        provider: LLMProvider.OPENROUTER,
        model: PLATFORM_MODELS.structured,
        reasoning: false,
    });

    const { object: repairedArgs } = await generateObject({
        model,
        schema: tool.inputSchema,
        prompt: [
            `The model tried to call the tool "${toolCall.toolName}"` +
            ` with the following arguments:`,
            JSON.stringify(toolCall.input),
            `The tool accepts the following schema:`,
            JSON.stringify(tool?.inputSchema),
            'Please fix the inputs. Return the fixed inputs as a JSON object, DO NOT include any other text.',
        ].join('\n'),
    });

    return {
        type: 'tool-call' as const,
        toolCallId: toolCall.toolCallId,
        toolName: toolCall.toolName,
        input: JSON.stringify(repairedArgs),
    };
}
