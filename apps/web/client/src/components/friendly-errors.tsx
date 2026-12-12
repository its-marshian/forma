'use client';

import { transKeys } from '@/i18n/keys';
import { registerStoreTranslator } from '@/i18n/store-translator';
import { registerErrorTranslator } from '@/utils/friendly-error';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

/** Gives `friendlyError` the app's translations, so stores and helpers can show plain messages. */
export function FriendlyErrors() {
    const t = useTranslations();
    useEffect(() => {
        registerErrorTranslator((kind) => t(transKeys.errors.friendly[kind]));
        registerStoreTranslator(t);
        return () => {
            registerErrorTranslator(null);
            registerStoreTranslator(null);
        };
    }, [t]);
    return null;
}
