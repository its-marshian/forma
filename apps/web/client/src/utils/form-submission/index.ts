/** Field names the form endpoint reads itself instead of emailing. */
export const FORM_CONTROL_FIELDS = {
    /** Hidden field real people leave empty; bots fill it in. */
    honeypot: '_gotcha',
    /** Where to send the visitor after a plain (no JavaScript) form post. */
    redirect: '_redirect',
} as const;

const MAX_FIELDS = 30;
const MAX_LABEL = 100;
const MAX_VALUE = 5000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ParsedSubmission {
    fields: [label: string, value: string][];
    replyTo: string | null;
    isSpam: boolean;
    redirect: string | null;
}

/** Turns `full_name`, `fullName` or `full-name` into "Full name". */
export function fieldLabel(name: string): string {
    const words = name
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[_\-.[\]]+/g, ' ')
        .trim()
        .toLowerCase();
    return (words.charAt(0).toUpperCase() + words.slice(1)).slice(0, MAX_LABEL) || 'Field';
}

/** Reads what a visitor sent, keeping only text fields, within sensible limits. */
export function parseSubmission(entries: Iterable<[string, unknown]>): ParsedSubmission {
    const fields: [string, string][] = [];
    let replyTo: string | null = null;
    let isSpam = false;
    let redirect: string | null = null;

    for (const [name, raw] of entries) {
        if (typeof raw !== 'string' && typeof raw !== 'number' && typeof raw !== 'boolean') continue;
        const value = String(raw).trim().slice(0, MAX_VALUE);
        if (name === FORM_CONTROL_FIELDS.honeypot) {
            if (value) isSpam = true;
            continue;
        }
        if (name === FORM_CONTROL_FIELDS.redirect) {
            redirect = /^https?:\/\//.test(value) ? value : null;
            continue;
        }
        if (name.startsWith('_') || !value || fields.length >= MAX_FIELDS) continue;
        if (!replyTo && /e-?mail/i.test(name) && EMAIL.test(value)) replyTo = value;
        fields.push([fieldLabel(name), value]);
    }
    return { fields, replyTo, isSpam, redirect };
}
