import { transKeys } from '@/i18n/keys';
import { getTranslations } from 'next-intl/server';
import { Icons } from "@onlook/ui/icons";
import MessageScreen from "../message-screen";

export default async function Cancel() {
    const t = await getTranslations();
    return (
        <MessageScreen
            title={t(transKeys.pages.stripe.canceledTitle)}
            message={t(transKeys.pages.stripe.canceledMessage)}
            icon={<Icons.CheckCircled className="size-10 text-green-500" />}
        />
    );
}