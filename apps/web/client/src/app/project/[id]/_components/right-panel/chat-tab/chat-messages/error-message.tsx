import { useStateManager } from '@/components/store/state';
import { transKeys } from '@/i18n/keys';
import { friendlyError } from '@/utils/friendly-error';
import type { Usage } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

interface ErrorMessageProps {
    error: Error;
    /** Sends the last request again. */
    onRetry?: () => void;
}

export const ErrorMessage = observer(({ error: chatError, onRetry }: ErrorMessageProps) => {
    const stateManager = useStateManager();
    const t = useTranslations();

    // Parse error to extract usage and message
    let usage: Usage | null = null;
    let errorMessage: string | null = null;
    let isRaw = false;

    try {
        const parsed = JSON.parse(chatError.message) as {
            code: number;
            error: string;
            usage: Usage;
        };
        if (parsed && typeof parsed === 'object') {
            if (parsed.code === 402 && parsed.usage) {
                usage = parsed.usage;
                errorMessage = parsed.error || 'Message limit exceeded.';
            } else {
                errorMessage = parsed.error || chatError.toString();
                isRaw = true;
            }
        }
    } catch (e) {
        // Not JSON, use raw error message
        errorMessage = chatError.message || chatError.toString();
        isRaw = true;
    }
    // Raw text ("Provider not initialized", stack traces…) is logged for us and shown in plain words.
    const shown = useMemo(
        () => (isRaw && errorMessage ? friendlyError(new Error(errorMessage), 'chat') : errorMessage),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [chatError],
    );

    if (usage) {
        return (
            <div className="flex w-full flex-col items-center justify-center gap-2 text-small px-4 pb-4">
                <p className="text-foreground-secondary text-mini my-1 select-none">
                    {usage.period === 'day'
                        ? t(transKeys.editor.chat.dailyLimit, { count: usage.limitCount })
                        : t(transKeys.editor.chat.monthlyLimit, { count: usage.limitCount })}
                </p>
                <Button
                    className="w-full mx-10"
                    onClick={() => (stateManager.isSubscriptionModalOpen = true)}
                >
                    {usage.period === 'day' ? t(transKeys.editor.chat.moreDaily) : t(transKeys.editor.chat.moreMonthly)}
                </Button>
            </div>
        );
    }

    if (shown) {
        return (
            <div className="mx-4 mb-2 flex flex-col gap-2 rounded-lg border border-border bg-background-secondary px-3 py-2 text-small">
                <div className="flex items-start gap-2 text-foreground-primary">
                    <Icons.ExclamationTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <p className="text-mini">{shown}</p>
                </div>
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="flex h-7 items-center gap-1.5 self-start rounded-md border border-border px-2.5 text-mini font-medium text-foreground-primary hover:bg-background-active"
                    >
                        <Icons.Reload className="h-3.5 w-3.5" />
                        {t(transKeys.errors.tryAgain)}
                    </button>
                )}
            </div>
        );
    }

    return null;
});
