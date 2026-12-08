import type { Metadata } from 'next';
import { Routes } from '@/utils/constants';
import Link from 'next/link';
import { LEGAL, LegalList, LegalPage, LegalSection, Mail } from '../_components/legal';

export const metadata: Metadata = { title: 'Terms of Service | Lathe' };

/**
 * Lathe's Terms of Service, in plain English. Not yet reviewed by a lawyer: see `LEGAL` for the
 * facts still to fill in (plan, Milestone 0).
 */
export default function TermsPage() {
    return (
        <LegalPage title="Terms of Service">
            <p>
                These terms are an agreement between you and {LEGAL.COMPANY} (&quot;Lathe&quot;, &quot;we&quot;, &quot;us&quot;)
                about your use of the Lathe website, editor, publishing and related services (the &quot;Services&quot;).
                By creating an account or using the Services you agree to them. If you use Lathe for an organisation,
                you confirm you may accept these terms on its behalf, and &quot;you&quot; includes that organisation.
            </p>
            <p>
                Our <Link href="/privacy-policy" className="text-foreground-primary underline">Privacy Policy</Link>{' '}
                explains how we handle personal data and forms part of these terms. Questions? Write to{' '}
                <Mail to={LEGAL.CONTACT_EMAIL} />.
            </p>

            <LegalSection title="1. Your account">
                <LegalList
                    items={[
                        `You must be at least ${LEGAL.MIN_AGE} years old to use Lathe.`,
                        'Give accurate sign-up details and keep them up to date.',
                        'Keep your sign-in secure. You are responsible for what happens under your account; tell us straight away if you think someone else has used it.',
                        'You can invite other people to your projects. You are responsible for who you invite and what access you give them.',
                    ]}
                />
            </LegalSection>

            <LegalSection title="2. Using Lathe">
                <p>
                    We give you a personal, non-exclusive, non-transferable right to use the Services under these
                    terms. Please don&apos;t:
                </p>
                <LegalList
                    items={[
                        'break the law, or infringe anyone else’s rights, including copyright, trademark and privacy;',
                        'publish content that is illegal, deceptive, hateful, harassing, sexually exploits anyone, or encourages violence or self-harm;',
                        'build phishing pages, malware, scams or sites that pretend to be someone else;',
                        'send spam, or use contact forms or email features to contact people who did not ask to hear from you;',
                        'attack, overload or probe the Services, get around usage limits or security, or access other people’s accounts or projects;',
                        'use the Services to mine cryptocurrency or run workloads unrelated to building websites and apps;',
                        'resell or provide the Services to others as your own service without our written agreement.',
                    ]}
                />
                <p>We may set reasonable limits on usage, such as AI messages, projects, storage or build time.</p>
            </LegalSection>

            <LegalSection title="3. Your content and your code">
                <p>
                    &quot;Your Content&quot; means what you put into Lathe or create with it: descriptions, chat
                    messages, images, files, code, and the sites and apps you build.
                </p>
                <LegalList
                    items={[
                        'You own Your Content, including the code Lathe generates for you. You can download it at any time and use it anywhere, subject to the licences of any open-source software it includes.',
                        'You give us permission to store, copy, process, display and publish Your Content only as needed to run, secure and improve the Services for you, for example to show your site in the editor, send it to AI providers to answer your requests, and host it when you publish.',
                        'We do not use Your Content to train AI models.',
                        'You confirm you have the rights to everything you upload or publish, and that it follows these terms.',
                    ]}
                />
            </LegalSection>

            <LegalSection title="4. AI features">
                <p>
                    Lathe uses AI models from third-party providers to build and change your projects. AI output can be
                    wrong, incomplete or similar to output other people receive, so check it before you publish or rely
                    on it, especially facts, prices, legal text and anything about health or money. You are responsible
                    for what you publish. Every AI change can be undone, but please keep your own copy of anything
                    important.
                </p>
            </LegalSection>

            <LegalSection title="5. Publishing your site">
                <LegalList
                    items={[
                        'When you publish, your site is publicly available at the address shown. Sites on a free Lathe address may show a small “Built with Lathe” badge.',
                        'To use your own domain you need a plan that includes it and the right to use that domain. You manage the domain with your domain provider.',
                        'You are responsible for your published site, including its content, any legal notices it needs (such as a privacy notice for your visitors), and how you use messages people send through its forms.',
                        'When a visitor submits a contact form on your site, we pass the message to you by email. We handle that data on your behalf, as described in our Privacy Policy.',
                        'We may take down a published site, without notice where necessary, if it breaks these terms or the law, or puts the Services or others at risk.',
                    ]}
                />
            </LegalSection>

            <LegalSection title="6. Plans and payment">
                <LegalList
                    items={[
                        'While Lathe is in beta, every feature is free. We will tell you before any feature you use starts to cost money.',
                        <>
                            Paid plans are described on our <Link href={Routes.PRICING} className="text-foreground-primary underline">pricing page</Link>.
                            They are billed in advance for each period through our payment provider, Stripe, and renew
                            automatically until you cancel.
                        </>,
                        'You can cancel at any time in your account settings. Your plan stays active until the end of the period you have paid for. Payments are not refundable except where the law requires.',
                        'We may change prices with at least 30 days’ notice. The change applies from your next billing period, and you can cancel before it does.',
                        'Prices may not include taxes, which you pay where they apply.',
                    ]}
                />
            </LegalSection>

            <LegalSection title="7. Our software and open source">
                <p>
                    We own the Services, including the Lathe editor, name and logo, except Your Content and third-party
                    software. Lathe is built on open-source software, including Onlook, which is licensed under the
                    Apache License 2.0. Open-source components are governed by their own licences, and nothing in these
                    terms limits the rights those licences give you.
                </p>
                <p>
                    If you send us ideas or feedback, we may use them without owing you anything. Thank you.
                </p>
            </LegalSection>

            <LegalSection title="8. Other services">
                <p>
                    Lathe connects to services run by others, such as GitHub, domain providers and payment providers.
                    Your use of those services is governed by their own terms, and we are not responsible for them.
                </p>
            </LegalSection>

            <LegalSection title="9. Ending your use of Lathe">
                <LegalList
                    items={[
                        'You can stop using Lathe at any time and delete your account in your account settings. Deleting your account deletes your projects, so download anything you want to keep first. To take a published site offline, unpublish it before you delete your account, or ask us to.',
                        'We may suspend or close your account if you seriously or repeatedly break these terms, if the law requires it, or to protect the Services or others. Where reasonable, we will tell you first and give you a chance to download Your Content.',
                        'If we stop offering the Services, we will give you reasonable notice so you can download Your Content.',
                        'Sections 3, 7 and 10 to 13 continue to apply after your use ends.',
                    ]}
                />
            </LegalSection>

            <LegalSection title="10. No warranty">
                <p>
                    We work hard to keep Lathe reliable, but the Services are provided &quot;as is&quot; and &quot;as
                    available&quot;. To the extent the law allows, we make no promises that they will be uninterrupted,
                    error-free or fit for a particular purpose, and we disclaim all implied warranties, including
                    merchantability, fitness for a particular purpose and non-infringement.
                </p>
            </LegalSection>

            <LegalSection title="11. Limits on liability">
                <p>
                    To the extent the law allows, we are not liable for indirect, incidental, special, consequential or
                    punitive losses, or for lost profits, revenue, data or goodwill. Our total liability for all claims
                    relating to the Services is limited to the greater of the amount you paid us in the 12 months before
                    the claim arose and US$100.
                </p>
                <p>
                    Nothing in these terms limits liability that cannot be limited by law, such as liability for fraud,
                    or for death or personal injury caused by negligence, or your rights as a consumer under mandatory
                    law where you live.
                </p>
            </LegalSection>

            <LegalSection title="12. Indemnity">
                <p>
                    If someone makes a claim against us because of Your Content, your published site, or your breach of
                    these terms or the law, you will cover our reasonable costs and losses from that claim, to the
                    extent the law allows. This section does not apply to consumers where the law forbids it.
                </p>
            </LegalSection>

            <LegalSection title="13. Disputes">
                <p>
                    These terms are governed by the laws of {LEGAL.GOVERNING_LAW}, and disputes will be heard by the
                    courts of {LEGAL.VENUE}, unless mandatory law where you live gives you the right to bring a claim in
                    your local courts. Before starting a claim, please contact us so we can try to resolve it informally.
                </p>
            </LegalSection>

            <LegalSection title="14. Changes to these terms">
                <p>
                    We may update these terms as Lathe changes. For material changes we will give you at least 30
                    days&apos; notice by email or in the product before they take effect. If you keep using Lathe after
                    that, the new terms apply; if you don&apos;t agree, you can stop using Lathe and delete your account.
                </p>
            </LegalSection>

            <LegalSection title="15. General">
                <p>
                    These terms, together with any plan you buy and our Privacy Policy, are the whole agreement between
                    us about the Services. If part of them can&apos;t be enforced, the rest still applies. If we don&apos;t
                    enforce something straight away, we can still do so later. You may not transfer these terms without
                    our consent; we may transfer them to a company that takes over the Services, and will tell you if we
                    do.
                </p>
            </LegalSection>

            <LegalSection title="16. Contact">
                <p>
                    {LEGAL.COMPANY}, {LEGAL.ADDRESS}. Email <Mail to={LEGAL.CONTACT_EMAIL} />.
                </p>
            </LegalSection>
        </LegalPage>
    );
}
