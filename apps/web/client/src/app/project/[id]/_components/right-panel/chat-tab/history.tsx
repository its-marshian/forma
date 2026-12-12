import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { useEditorEngine } from '@/components/store/editor';
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@onlook/ui/alert-dialog';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { Popover, PopoverAnchor, PopoverContent } from '@onlook/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';

import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { clickOnEnterOrSpace } from '@/utils/a11y';

interface ChatHistoryProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}

export const ChatHistory = observer(({ isOpen, onOpenChange }: ChatHistoryProps) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [conversationToDelete, setConversationToDelete] = useState<string | null>(null);

    const handlePopoverOpenChange = (open: boolean) => {
        if (!showDeleteDialog) {
            onOpenChange(open);
        }
    };

    const handleDeleteConversation = () => {
        if (conversationToDelete) {
            editorEngine.chat.conversation.deleteConversation(conversationToDelete);
            setShowDeleteDialog(false);
            setConversationToDelete(null);
        }
    };

    const groups = [{ name: 'Today' }];

    // Sort conversations by creation time, newest first
    const sortedConversations = [...editorEngine.chat.conversation.conversations].sort((a, b) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return (
        <Popover open={isOpen} onOpenChange={handlePopoverOpenChange}>
            <PopoverAnchor className="absolute -left-2 top-0" />
            <PopoverContent side="left" align="start" className="rounded-xl p-0">
                <div className="flex flex-col select-none">
                    <div className="border-b">
                        <div className="flex flex-row justify-between items-center p-1 h-fit text-xs text-foreground-tertiary">
                            <span className="px-2">{t(transKeys.editor.chat.history)}</span>
                            <Button aria-label={t(transKeys.common.close)}
                                variant={'ghost'}
                                size={'icon'}
                                className="p-2 w-fit hover:bg-transparent"
                                onClick={() => onOpenChange(false)}
                            >
                                <Icons.CrossL />
                            </Button>
                        </div>
                    </div>
                    <div className="flex flex-col gap-2 p-2 text-foreground-tertiary">
                        <div className="flex flex-col">
                            {groups.map((group) => (
                                <div className="flex flex-col gap-1" key={group.name}>
                                    <span className="text-[0.7rem] px-2">{group.name}</span>
                                    <div className="flex flex-col">
                                        {sortedConversations.map((conversation) => (
                                            <div role="button" tabIndex={0} onKeyDown={clickOnEnterOrSpace}
                                                className={cn(
                                                    'flex flex-row w-full py-2 items-center rounded-md hover:bg-background-onlook cursor-pointer select-none group relative',
                                                    conversation.id ===
                                                    editorEngine.chat.conversation.current?.id &&
                                                    'bg-background-onlook text-foreground-brand font-semibold',
                                                )}
                                                key={conversation.id}
                                                onClick={() =>
                                                    editorEngine.chat.conversation.selectConversation(
                                                        conversation.id,
                                                    )
                                                }
                                            >
                                                <Icons.ChatBubble className="flex-none mx-2" />
                                                <span className="text-xs truncate w-80 text-left">
                                                    {conversation.title ?? t(transKeys.editor.chat.untitled)}
                                                </span>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button aria-label={t(transKeys.editor.chat.deleteConversation)}
                                                            variant={'ghost'}
                                                            size={'icon'}
                                                            className="absolute right-0 px-2.5 py-2 top-1/2 -translate-y-1/2 w-fit h-fit opacity-0 group-hover:opacity-100 group-hover:bg-background-primary hover:bg-background-tertiary z-10"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setConversationToDelete(
                                                                    conversation.id,
                                                                );
                                                                setShowDeleteDialog(true);
                                                            }}
                                                        >
                                                            <Icons.Trash className="w-4 h-4" />
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right">
                                                        <p className="font-normal">
                                                            {t(transKeys.editor.chat.deleteConversation)}
                                                        </p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </PopoverContent>
            <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {t(transKeys.editor.chat.deleteTitle)}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {t(transKeys.editor.chat.deleteDescription)}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <Button variant={'ghost'} onClick={() => setShowDeleteDialog(false)}>
                            {t(transKeys.common.cancel)}
                        </Button>
                        <Button
                            variant={'destructive'}
                            className="rounded-md text-sm"
                            onClick={handleDeleteConversation}
                        >
                            {t(transKeys.common.delete)}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Popover>
    );
});
