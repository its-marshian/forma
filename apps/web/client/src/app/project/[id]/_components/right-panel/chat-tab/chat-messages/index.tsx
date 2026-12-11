'use client';

import type { EditMessage } from '@/app/project/[id]/_hooks/use-chat';
import { useEditorEngine } from '@/components/store/editor';
import { Workspace } from '@/components/store/editor/state';
import { Sparkles } from 'lucide-react';
import { transKeys } from '@/i18n/keys';
import { ChatType, MessageCheckpointType, type ChatMessage } from '@onlook/models/chat';
import {
    Conversation,
    ConversationContent,
    ConversationScrollButton
} from '@onlook/ui/ai-elements';
import { Icons } from '@onlook/ui/icons';
import { assertNever } from '@onlook/utility';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { AiChangeBar } from './ai-change-bar';
import { AssistantMessage } from './assistant-message';
import { ErrorMessage } from './error-message';
import { DesignReviewButton } from '../design-review/review-button';
import { NextSteps } from './next-steps';
import { FirstTimeTip } from '../../../onboarding/first-time-tip';
import { getUserMessageContent, UserMessage } from './user-message';

interface ChatMessagesProps {
    messages: ChatMessage[];
    onEditMessage: EditMessage;
    isStreaming: boolean;
    error?: Error;
}

export const ChatMessages = observer(({
    messages,
    onEditMessage,
    isStreaming,
    error,
}: ChatMessagesProps) => {
    const editorEngine = useEditorEngine();
    const t = useTranslations();

    const renderMessage = useCallback(
        (message: ChatMessage) => {
            let messageNode;
            switch (message.role) {
                case 'assistant':
                    messageNode = <AssistantMessage key={message.id} message={message} isStreaming={isStreaming} />;
                    break;
                case 'user':
                    messageNode = (
                        <UserMessage
                            key={message.id}
                            onEditMessage={onEditMessage}
                            message={message}
                        />
                    );
                    break;
                case 'system':
                    messageNode = null;
                    break;
                default:
                    assertNever(message.role);
            }
            return <div key={message.id} className="my-2">{messageNode}</div>;
        },
        [onEditMessage, isStreaming],
    );

    // The latest AI reply gets "what changed" and "Undo this change" once it has finished.
    const lastAssistantIndex = messages.findLastIndex((m) => m.role === 'assistant');
    const promptMessage = messages.slice(0, Math.max(lastAssistantIndex, 0)).findLast((m) => m.role === 'user');
    const beforeCheckpoint = promptMessage?.metadata?.checkpoints?.find(
        (c) => c.type === MessageCheckpointType.GIT_BEFORE,
    );
    const afterCheckpoint = promptMessage?.metadata?.checkpoints?.find(
        (c) => c.type === MessageCheckpointType.GIT && c.branchId === beforeCheckpoint?.branchId,
    );
    const lastUserMessage = messages.findLast((m) => m.role === 'user');
    const showChangeBar =!isStreaming && lastAssistantIndex === messages.length - 1 && !!beforeCheckpoint;
    const showNextSteps =
        editorEngine.state.workspace === Workspace.SIMPLE &&
        !isStreaming &&
        !error &&
        lastAssistantIndex >= 0 &&
        lastAssistantIndex === messages.length - 1;

    if ((!messages || messages.length === 0) && editorEngine.state.workspace === Workspace.SIMPLE) {
        return (
            <div className="flex h-full flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
                <span className="bg-temper mb-1 flex h-9 w-9 items-center justify-center rounded-lg">
                    <Sparkles className="h-4 w-4 text-white" />
                </span>
                <p className="text-small font-medium text-foreground-primary">
                    {t(transKeys.editor.panels.edit.tabs.chat.autonomousEmpty.title)}
                </p>
                <p className="max-w-[300px] text-mini text-balance text-foreground-secondary">
                    {t(transKeys.editor.panels.edit.tabs.chat.autonomousEmpty.description)}
                </p>
                <DesignReviewButton className="mt-4" />
                <NextSteps refreshKey={0} centered className="mt-2 max-w-[320px]" />
            </div>
        );
    }

    if (!messages || messages.length === 0) {
        return (
            !editorEngine.elements.selected.length && (
                <div className="flex-1 flex flex-col items-center justify-center text-foreground-tertiary/80 h-full">
                    <Icons.EmptyState className="size-32" />
                    <p className="text-center text-regular-plus text-balance max-w-[300px]">
                        {t(transKeys.editor.panels.edit.tabs.chat.emptyState)}
                    </p>
                    <DesignReviewButton className="mt-4" />
                </div>
            )
        );
    }

    return (
        <Conversation>
            <ConversationContent className="p-0 m-0">
                {messages.map((message) => renderMessage(message))}
                {showChangeBar && beforeCheckpoint && (
                    <AiChangeBar key={promptMessage?.id} before={beforeCheckpoint} after={afterCheckpoint} />
                )}
                {showChangeBar && editorEngine.state.workspace === Workspace.SIMPLE && (
                    <FirstTimeTip id="aiChange" className="mx-4 mb-2" />
                )}
                {showNextSteps && <NextSteps refreshKey={messages.length} className="px-4 pb-2 pt-1" />}
                {error && (
                    <ErrorMessage
                        error={error}
                        onRetry={
                            lastUserMessage
                                ? () =>
                                      void onEditMessage(
                                          lastUserMessage.id,
                                          getUserMessageContent(lastUserMessage),
                                          ChatType.EDIT,
                                      )
                                : undefined
                        }
                    />
                )}
                {isStreaming && <div className="flex w-full h-full flex-row items-center gap-2 px-4 my-2 text-small content-start text-foreground-secondary">
                    <Icons.LoadingSpinner className="animate-spin" />
                    <p>{t(transKeys.editor.chat.thinking)}</p>
                </div>}
            </ConversationContent>
            <ConversationScrollButton />
        </Conversation>
    );
});

