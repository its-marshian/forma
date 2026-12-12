import '@/styles/globals.css';
import '@onlook/ui/globals.css';

import { FriendlyErrors } from '@/components/friendly-errors';
import { TelemetryProvider } from '@/components/telemetry-provider';
import { SITE_URL } from '@/utils/constants';
import { FeatureFlagsProvider } from '@/hooks/use-feature-flags';
import { TRPCReactProvider } from '@/trpc/react';
import { Toaster } from '@onlook/ui/sonner';
import { type Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { Archivo, JetBrains_Mono } from 'next/font/google';
import { ThemeProvider } from './_components/theme';
import { AuthProvider } from './auth/auth-context';
import { faqSchema, organizationSchema } from './seo';

const title = 'Lathe – The design tool that ships your website';
const description =
    'Describe your business and Lathe builds you a real website. Change anything by clicking on it or asking the AI. Every design is real code you own and can export.';

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    icons: [
        { rel: 'icon', url: '/favicon.ico' },
        { rel: 'icon', url: '/brand/lathe-icon-192.png', type: 'image/png', sizes: '192x192' },
        { rel: 'apple-touch-icon', url: '/brand/apple-touch-icon.png' },
    ],
    openGraph: {
        url: SITE_URL,
        type: 'website',
        siteName: 'Lathe',
        title,
        description,
    },
    twitter: {
        card: 'summary_large_image',
        title,
        description,
    },
};

// Lathe typography: Archivo (UI at normal width, headlines at 125% width via
// `font-display`) and JetBrains Mono for readouts. Wired to `font-sans`,
// `font-display` and `font-mono` in @onlook/ui/globals.css.
const archivo = Archivo({
    subsets: ['latin'],
    axes: ['wdth'],
    variable: '--font-archivo',
});

const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    variable: '--font-jetbrains',
});

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const locale = await getLocale();

    return (
        <html
            lang={locale}
            className={`${archivo.variable} ${jetbrainsMono.variable}`}
            suppressHydrationWarning
        >
            <head>
                <link rel="canonical" href={`${SITE_URL}/`} />
                <meta name="robots" content="index, follow" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
                />
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                />
            </head>
            <body>
                <TRPCReactProvider>
                    <FeatureFlagsProvider>
                        <TelemetryProvider>
                            <ThemeProvider
                                attribute="class"
                                forcedTheme="dark"
                                enableSystem
                                disableTransitionOnChange
                            >
                                <AuthProvider>
                                    <NextIntlClientProvider>
                                        {children}
                                        <Toaster />
                                        <FriendlyErrors />
                                    </NextIntlClientProvider>
                                </AuthProvider>
                            </ThemeProvider>
                        </TelemetryProvider>
                    </FeatureFlagsProvider>
                </TRPCReactProvider>
            </body>
        </html>
    );
}
