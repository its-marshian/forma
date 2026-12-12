'use client';

import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { openFeedbackWidget } from '@/utils/telemetry';
import { Icons } from '@onlook/ui/icons';
import { observer } from 'mobx-react-lite';

export const HelpButton = observer(() => {
    const t = useTranslations();
    return (
        <button
            aria-label={t(transKeys.editor.help.open)}
            className="w-12 h-10 rounded-lg flex flex-col items-center justify-center text-foreground-tertiary transition-colors hover:bg-background-hover hover:text-foreground-primary"
            onClick={() => void openFeedbackWidget()}
        >
            <Icons.QuestionMarkCircled className="w-4 h-4" />
        </button>
    );
});

