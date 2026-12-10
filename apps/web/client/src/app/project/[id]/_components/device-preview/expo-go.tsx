'use client';

import { transKeys } from '@/i18n/keys';
import { expoGoUrl, isLocalHost } from '@/utils/expo-go';
import { Popover, PopoverContent, PopoverTrigger } from '@onlook/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { Check, Copy, QrCode } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';

/**
 * "Open on your phone" for mobile apps: a QR code that opens the running app in Expo Go.
 * `frameUrl` is the stored sandbox URL (not the editor's proxied one), which the phone opens directly.
 */
export function ExpoGoButton({ frameUrl }: { frameUrl: string }) {
    const t = useTranslations();
    const [copied, setCopied] = useState(false);
    const url = expoGoUrl(frameUrl);
    if (!url) return null;
    const local = isLocalHost(frameUrl);

    const copy = () => {
        void navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    };

    return (
        <Popover>
            <Tooltip>
                <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                        <button
                            type="button"
                            aria-label={t(transKeys.editor.devicePreview.openOnPhone)}
                            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-mini font-medium text-foreground-secondary transition-colors hover:bg-background-hover hover:text-foreground-primary"
                        >
                            <QrCode className="h-3.5 w-3.5" />
                            <span className="hidden lg:inline">{t(transKeys.editor.devicePreview.openOnPhone)}</span>
                        </button>
                    </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom" hideArrow className="lg:hidden">
                    {t(transKeys.editor.devicePreview.openOnPhone)}
                </TooltipContent>
            </Tooltip>
            {/* Above the Preview overlay (z-60). */}
            <PopoverContent align="end" className="z-[70] w-72 p-4">
                <p className="text-small font-medium text-foreground-primary">
                    {t(transKeys.editor.devicePreview.openOnPhoneTitle)}
                </p>
                {local ? (
                    <p className="mt-2 text-mini text-foreground-secondary">
                        {t(transKeys.editor.devicePreview.openOnPhoneLocal)}
                    </p>
                ) : (
                    <>
                        <div className="mx-auto mt-3 w-fit rounded-lg bg-white p-3">
                            <QRCodeSVG value={url} size={176} level="M" marginSize={0} />
                        </div>
                        <p className="mt-3 text-mini text-foreground-secondary">
                            {t(transKeys.editor.devicePreview.openOnPhoneSteps)}
                        </p>
                        <p className="mt-1 text-mini text-foreground-tertiary">
                            {t(transKeys.editor.devicePreview.openOnPhoneFirstLoad)}
                        </p>
                    </>
                )}
                <button
                    type="button"
                    onClick={copy}
                    className="mt-3 flex w-full items-center gap-2 rounded-md border border-border px-2 py-1.5 text-left transition-colors hover:bg-background-hover"
                >
                    <span className="min-w-0 flex-1 truncate font-mono text-micro text-foreground-tertiary">{url}</span>
                    <span className="flex shrink-0 items-center gap-1 text-mini text-foreground-secondary">
                        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {t(copied ? transKeys.editor.devicePreview.copied : transKeys.editor.devicePreview.copyLink)}
                    </span>
                </button>
            </PopoverContent>
        </Popover>
    );
}
