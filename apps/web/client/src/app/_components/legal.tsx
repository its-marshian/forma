import { CONTACT_EMAIL, SUPPORT_EMAIL } from '@onlook/constants';
import type { ReactNode } from 'react';
import { WebsiteLayout } from './website-layout';

/**
 * Facts the Terms and Privacy Policy depend on. Values in [brackets] are not decided yet: fill
 * them in (with a lawyer) before launch. The pages show a draft notice until every one is set.
 */
export const LEGAL = {
    /** The company that runs Lathe, as registered. */
    COMPANY: '[Company legal name]',
    /** Registered postal address for legal notices. */
    ADDRESS: '[Registered address]',
    /** Law that governs the Terms, e.g. "the State of Delaware, USA". */
    GOVERNING_LAW: '[Governing law]',
    /** Courts for disputes, e.g. "Wilmington, Delaware". */
    VENUE: '[Courts / venue]',
    /** Date this version takes effect. */
    EFFECTIVE_DATE: '[Effective date]',
    PRIVACY_EMAIL: SUPPORT_EMAIL,
    CONTACT_EMAIL,
    /** Minimum age to use Lathe. */
    MIN_AGE: 16,
} as const;

export const LEGAL_IS_DRAFT = Object.values(LEGAL).some(
    (value) => typeof value === 'string' && value.startsWith('['),
);

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
    return (
        <WebsiteLayout showFooter={true}>
            <main className="flex-1 pt-16">
                <div className="max-w-3xl mx-auto px-8 py-16">
                    <h1 className="text-4xl font-light text-foreground-primary mb-4">{title}</h1>
                    <p className="text-foreground-secondary mb-8">Effective {LEGAL.EFFECTIVE_DATE}</p>
                    {LEGAL_IS_DRAFT && (
                        <p className="mb-10 rounded-md border border-signal-orange/40 bg-signal-orange/10 px-4 py-3 text-small text-foreground-primary">
                            Draft: details in [brackets] will be completed before Lathe launches publicly.
                        </p>
                    )}
                    <div className="flex flex-col gap-4 text-foreground-secondary leading-relaxed">{children}</div>
                </div>
            </main>
        </WebsiteLayout>
    );
}

export function LegalSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
    return (
        <section id={id} className="flex flex-col gap-4 scroll-mt-24">
            <h2 className="text-2xl font-light text-foreground-primary mt-8">{title}</h2>
            {children}
        </section>
    );
}

export function LegalList({ items }: { items: ReactNode[] }) {
    return (
        <ul className="list-disc pl-6 flex flex-col gap-2">
            {items.map((item, index) => (
                <li key={index}>{item}</li>
            ))}
        </ul>
    );
}

export function Mail({ to }: { to: string }) {
    return (
        <a href={`mailto:${to}`} className="text-foreground-primary underline">
            {to}
        </a>
    );
}
