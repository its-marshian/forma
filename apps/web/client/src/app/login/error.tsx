'use client';
import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
export default function ErrorPage() {
    const t = useTranslations();
    return <p>{t(transKeys.errors.friendly.generic)}</p>;
}
