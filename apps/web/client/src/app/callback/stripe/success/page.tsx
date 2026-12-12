'use client';

import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { Icons } from "@onlook/ui/icons";
import MessageScreen from "../message-screen";

export default function Success() {
    const t = useTranslations();
    return (
        <MessageScreen
            title={t(transKeys.pages.stripe.activatedTitle)}
            message={t(transKeys.pages.stripe.activatedMessage)}
            icon={<Icons.CheckCircled className="size-10 text-green-500" />}
        />
    )
}