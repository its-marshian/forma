import type { Metadata } from 'next';
import Link from 'next/link';
import { LEGAL, LegalList, LegalPage, LegalSection, Mail } from '../_components/legal';

export const metadata: Metadata = { title: 'Privacy Policy | Lathe' };

/** Who receives personal data, by purpose. Keep in step with the services in `src/env.ts`. */
const PROCESSORS: { purpose: string; providers: string }[] = [
    { purpose: 'Accounts, database and file storage', providers: 'Supabase' },
    { purpose: 'Running your project while you edit it', providers: 'Daytona' },
    { purpose: 'Hosting published sites', providers: 'Freestyle' },
    {
        purpose: 'AI features (building and changing your site)',
        providers: 'OpenRouter, Anthropic, OpenAI, Google, Morph and Relace',
    },
    { purpose: 'Web search and page reading for the AI, when it needs them', providers: 'Exa and Firecrawl' },
    { purpose: 'Monitoring AI requests for errors and quality', providers: 'Langfuse' },
    { purpose: 'Email (invitations, contact form messages, service email)', providers: 'Resend' },
    { purpose: 'Payments', providers: 'Stripe' },
    { purpose: 'Product analytics and session recordings', providers: 'PostHog' },
    { purpose: 'Support and feedback', providers: 'Gleap' },
    { purpose: 'Importing projects from GitHub, if you connect it', providers: 'GitHub' },
    { purpose: 'Cloud infrastructure', providers: 'Amazon Web Services and Google Cloud' },
];

/**
 * Lathe's Privacy Policy, in plain English. Not yet reviewed by a lawyer: see `LEGAL` for the
 * facts still to fill in (plan, Milestone 0).
 */
export default function PrivacyPage() {
    return (
        <LegalPage title="Privacy Policy">
            <p>
                This policy explains what personal data {LEGAL.COMPANY} (&quot;Lathe&quot;, &quot;we&quot;) collects
                when you use the Lathe website, editor and publishing services, why, who we share it with, and the
                choices you have. We are the controller of this data, except where we handle data for you about the
                visitors to your own sites (see section 6).
            </p>
            <p>
                The short version: we use your data to run Lathe for you. We don&apos;t sell it, we don&apos;t use it for
                advertising, and we don&apos;t use your projects or chat messages to train AI models.
            </p>

            <LegalSection title="1. What we collect">
                <LegalList
                    items={[
                        <><strong className="text-foreground-primary">Account details:</strong> your email address, and your name and profile picture if you sign in with a provider such as Google or GitHub.</>,
                        <><strong className="text-foreground-primary">Your projects:</strong> the descriptions, chat messages, images, files, code, brand settings and versions you create, and the details of people you invite.</>,
                        <><strong className="text-foreground-primary">Published sites:</strong> the content you publish and the domains you connect.</>,
                        <><strong className="text-foreground-primary">Payment details:</strong> handled by Stripe. We receive your plan and billing status, never your full card number.</>,
                        <><strong className="text-foreground-primary">Usage and device data:</strong> the pages and features you use, actions in the editor, session recordings of the Lathe app, error logs, your IP address, browser and device type.</>,
                        <><strong className="text-foreground-primary">Messages to us:</strong> what you send through the help button or by email.</>,
                        <><strong className="text-foreground-primary">GitHub data:</strong> if you connect GitHub, the account and repositories you choose to give Lathe access to.</>,
                    ]}
                />
            </LegalSection>

            <LegalSection title="2. How we use it">
                <LegalList
                    items={[
                        'To provide Lathe: create your account, run and save your projects, answer AI requests, publish your sites and send the emails you ask for (invitations and contact form messages).',
                        'To keep Lathe secure: prevent abuse and fraud, enforce our Terms and fix problems.',
                        'To improve Lathe: understand which features help and where people get stuck, using analytics and session recordings of the Lathe app (not of your published sites).',
                        'To talk to you: answer support questions and send service messages, such as security notices and changes to our terms. We only send product news if you agree, and you can unsubscribe at any time.',
                        'To handle payments and meet legal and tax obligations.',
                    ]}
                />
                <p>
                    Where data-protection law such as the GDPR applies, we rely on: performing our contract with you
                    (running Lathe); our legitimate interests (security, analytics, improving Lathe); your consent
                    (optional emails, and analytics where the law requires consent); and legal obligations.
                </p>
            </LegalSection>

            <LegalSection title="3. AI features">
                <p>
                    When you ask the AI for something, we send the request and the parts of your project it needs, such
                    as code, page structure, the element you selected and images you attached, to our AI providers to
                    produce the answer. Each provider handles that data under its own terms with us. We do not use your
                    projects or chat messages to train AI models.
                </p>
            </LegalSection>

            <LegalSection title="4. Who we share it with">
                <p>
                    We share personal data only with service providers that help us run Lathe, under contracts that
                    limit their use of it to providing their service to us:
                </p>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-small">
                        <thead>
                            <tr className="border-b border-border text-foreground-primary">
                                <th className="py-2 pr-4 font-medium">What for</th>
                                <th className="py-2 font-medium">Providers</th>
                            </tr>
                        </thead>
                        <tbody>
                            {PROCESSORS.map((row) => (
                                <tr key={row.purpose} className="border-b border-border/50 align-top">
                                    <td className="py-2 pr-4">{row.purpose}</td>
                                    <td className="py-2">{row.providers}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <p>We may also share personal data:</p>
                <LegalList
                    items={[
                        'with people you invite to a project, who can see that project;',
                        'when the law requires it, or to protect the rights, safety or property of our users, the public or Lathe;',
                        'with a company that takes over Lathe, which will be bound by this policy;',
                        'with anyone else when you ask us to.',
                    ]}
                />
                <p>
                    We do not sell personal data, and we do not share it for cross-context behavioural advertising.
                </p>
            </LegalSection>

            <LegalSection title="5. Cookies and similar technology">
                <LegalList
                    items={[
                        'Essential: keep you signed in and keep the editor working. These can’t be turned off.',
                        'Preferences: remember choices such as your workspace layout and which tips you have seen, stored in your browser.',
                        'Analytics: PostHog measures how Lathe is used and records sessions in the app.',
                    ]}
                />
                <p>We do not use advertising cookies. You can clear or block cookies in your browser settings.</p>
            </LegalSection>

            <LegalSection title="6. Visitors to sites built with Lathe">
                <p>
                    If you publish a site with Lathe, you decide what it collects from its visitors and you are
                    responsible for telling them, for example with your own privacy notice. When a visitor sends a
                    message through a contact form on your site, we process it on your behalf only to deliver it to you
                    by email. Visitors who want to use their privacy rights should contact the site owner; we will help
                    the owner respond.
                </p>
            </LegalSection>

            <LegalSection title="7. How long we keep it">
                <p>
                    We keep your account data and projects while your account is open. When you delete a project or
                    your account, we delete the related data from our live systems; copies in backups are deleted as
                    those backups expire. We keep some records longer where the law requires, such as invoices for tax.
                    Analytics data is kept in a form that does not identify you, or deleted, once it is no longer
                    needed.
                </p>
            </LegalSection>

            <LegalSection title="8. Security">
                <p>
                    We protect your data with encryption in transit, access controls and providers with strong security
                    practices. No system is perfectly secure, so please use a strong, unique sign-in and tell us at{' '}
                    <Mail to={LEGAL.PRIVACY_EMAIL} /> if you think your account has been compromised.
                </p>
            </LegalSection>

            <LegalSection title="9. International transfers">
                <p>
                    Our providers may process data in the United States and other countries. Where data-protection law
                    requires it, we use safeguards such as the European Commission&apos;s Standard Contractual Clauses
                    for these transfers.
                </p>
            </LegalSection>

            <LegalSection title="10. Your rights">
                <p>Depending on where you live, you may have the right to:</p>
                <LegalList
                    items={[
                        'see the personal data we hold about you and get a copy;',
                        'correct it, or have it deleted;',
                        'object to or restrict how we use it, or withdraw consent you gave;',
                        'receive your data in a portable format (you can also download any project yourself);',
                        'complain to your local data-protection authority.',
                    ]}
                />
                <p>
                    Email <Mail to={LEGAL.PRIVACY_EMAIL} /> to use any of these rights. We will reply within the time
                    the law sets, usually one month, and won&apos;t treat you differently for asking. California residents
                    have these rights under the CCPA; as above, we do not sell or share personal information.
                </p>
            </LegalSection>

            <LegalSection title="11. Children">
                <p>
                    Lathe is not for anyone under {LEGAL.MIN_AGE}. If you believe a child has given us personal data,
                    contact us and we will delete it.
                </p>
            </LegalSection>

            <LegalSection title="12. Changes to this policy">
                <p>
                    We will update this policy when our practices change, and tell you by email or in the product
                    before material changes take effect. The date at the top shows when it last changed.
                </p>
            </LegalSection>

            <LegalSection title="13. Contact">
                <p>
                    {LEGAL.COMPANY}, {LEGAL.ADDRESS}. Email <Mail to={LEGAL.PRIVACY_EMAIL} />. See also our{' '}
                    <Link href="/terms-of-service" className="text-foreground-primary underline">Terms of Service</Link>.
                </p>
            </LegalSection>
        </LegalPage>
    );
}
