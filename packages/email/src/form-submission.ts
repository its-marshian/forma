import { SUPPORT_EMAIL } from '@onlook/constants';
import type { Resend } from 'resend';

export interface FormSubmissionEmail {
    /** The site owner's address. */
    to: string;
    /** The site's name, as people know it. */
    siteName: string;
    /** Where the form was sent from, if the browser said. */
    pageUrl?: string | null;
    fields: [label: string, value: string][];
    /** The visitor's own address, so the owner can just press Reply. */
    replyTo?: string | null;
}

const escapeHtml = (text: string) =>
    text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

/** Emails the site owner what a visitor sent through a form on their published site (plan 2B item 8). */
export const sendFormSubmissionEmail = async (client: Resend, email: FormSubmissionEmail) => {
    const { to, siteName, pageUrl, fields, replyTo } = email;
    const subject = `New message from your website ${siteName}`;
    const text = [
        `Someone filled in a form on ${siteName}${pageUrl ? ` (${pageUrl})` : ''}:`,
        '',
        ...fields.map(([label, value]) => `${label}: ${value}`),
        '',
        replyTo ? 'Reply to this email to answer them.' : '',
    ].join('\n');
    const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#111">
<p>Someone filled in a form on <strong>${escapeHtml(siteName)}</strong>${pageUrl ? ` (<a href="${escapeHtml(pageUrl)}">${escapeHtml(pageUrl)}</a>)` : ''}:</p>
<table style="border-collapse:collapse">${fields
        .map(
            ([label, value]) =>
                `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top">${escapeHtml(label)}</td><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
        )
        .join('')}</table>
${replyTo ? '<p style="color:#666">Reply to this email to answer them.</p>' : ''}
</div>`;

    return await client.emails.send({
        from: `Lathe Forms <${SUPPORT_EMAIL}>`,
        to,
        subject,
        text,
        html,
        ...(replyTo ? { replyTo } : {}),
    });
};
