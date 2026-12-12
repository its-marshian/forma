'use client';

import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { LocalForageKeys, REQUIRE_SUBSCRIPTION, Routes } from '@/utils/constants';
import { sanitizeReturnUrl } from '@/utils/url';
import localforage from 'localforage';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { api } from '@/trpc/react';

export default function AuthRedirect() {
    const t = useTranslations();
    const router = useRouter();
    const { data: subscription, isLoading: subscriptionLoading } = api.subscription.get.useQuery(undefined, { enabled: REQUIRE_SUBSCRIPTION });
    const { data: legacySubscription, isLoading: legacyLoading } = api.subscription.getLegacySubscriptions.useQuery(undefined, {
        enabled: REQUIRE_SUBSCRIPTION,
    });

    useEffect(() => {
        const handleRedirect = async () => {
            // Wait for both subscription queries to complete
            if (REQUIRE_SUBSCRIPTION && (subscriptionLoading || legacyLoading)) {
                return;
            }

            const returnUrl = await localforage.getItem<string>(LocalForageKeys.RETURN_URL);
            await localforage.removeItem(LocalForageKeys.RETURN_URL);

            // If user has no active subscription or legacy subscription, redirect to demo-only page
            if (REQUIRE_SUBSCRIPTION && !subscription && !legacySubscription) {
                router.replace(Routes.DEMO_ONLY);
                return;
            }

            // Otherwise, redirect to their intended destination
            const sanitizedUrl = sanitizeReturnUrl(returnUrl);
            router.replace(sanitizedUrl);
        };
        handleRedirect();
    }, [router, subscription, legacySubscription, subscriptionLoading, legacyLoading]);

    return (
        <div className="flex h-screen w-screen items-center justify-center">
            <div className="text-center">
                <h1 className="text-2xl font-semibold mb-4">{t(transKeys.pages.redirect.title)}</h1>
                <p className="text-foreground-secondary">{t(transKeys.pages.redirect.description)}</p>
            </div>
        </div>
    );
} 