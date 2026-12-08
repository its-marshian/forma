import { env } from '@/env';
import { parseSubmission } from '@/utils/form-submission';
import { projects, userProjects, users } from '@onlook/db';
import { db } from '@onlook/db/src/client';
import { getResendClient, sendFormSubmissionEmail } from '@onlook/email';
import { ProjectRole } from '@onlook/models';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

/**
 * Contact forms that email the site owner, with no setup (plan 2B item 8). Forms on a Lathe site
 * post here (the AI is told the address); we email the project's owner and send the visitor on.
 * Public by design: anyone can post, so it is size-limited, rate-limited and has a bot trap.
 */

const MAX_BODY_BYTES = 64 * 1024;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const recent = new Map<string, number[]>();

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
};

export function OPTIONS() {
    return new Response(null, { status: 204, headers: CORS });
}

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
    const { projectId } = await params;
    const wantsJson =
        (request.headers.get('accept') ?? '').includes('application/json') ||
        (request.headers.get('content-type') ?? '').includes('application/json');
    const reply = (status: number, body: { ok: boolean; error?: string }, redirect?: string | null) => {
        if (wantsJson) {
            return Response.json(body, { status, headers: CORS });
        }
        if (body.ok && redirect) {
            return new Response(null, { status: 303, headers: { ...CORS, Location: redirect } });
        }
        return new Response(resultPage(body.ok, request.headers.get('referer')), {
            status,
            headers: { ...CORS, 'Content-Type': 'text/html; charset=utf-8' },
        });
    };

    if (!z.uuid().safeParse(projectId).success) return reply(404, { ok: false, error: 'not_found' });
    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
        return reply(413, { ok: false, error: 'too_large' });
    }

    // A few messages per visitor per site is plenty; more is almost always a bot.
    const visitor = (request.headers.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || 'unknown';
    const key = `${projectId}:${visitor}`;
    const now = Date.now();
    const times = (recent.get(key) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
    if (times.length >= RATE_MAX) return reply(429, { ok: false, error: 'too_many' });
    recent.set(key, [...times, now]);

    let entries: [string, unknown][];
    try {
        if (wantsJson) {
            const body: unknown = await request.json();
            entries = body && typeof body === 'object' ? Object.entries(body) : [];
        } else {
            entries = Array.from((await request.formData()).entries());
        }
    } catch {
        return reply(400, { ok: false, error: 'bad_request' });
    }

    const submission = parseSubmission(entries);
    // Bots get a normal-looking success so they don't learn to avoid the trap.
    if (submission.isSpam) return reply(200, { ok: true }, submission.redirect);
    if (submission.fields.length === 0) return reply(400, { ok: false, error: 'empty' });

    const [owner] = await db
        .select({ email: users.email, siteName: projects.name })
        .from(userProjects)
        .innerJoin(users, eq(users.id, userProjects.userId))
        .innerJoin(projects, eq(projects.id, userProjects.projectId))
        .where(and(eq(userProjects.projectId, projectId), eq(userProjects.role, ProjectRole.OWNER)))
        .limit(1);
    if (!owner?.email) return reply(404, { ok: false, error: 'not_found' });

    if (!env.RESEND_API_KEY) {
        console.error('[forms] RESEND_API_KEY is not set; a form submission could not be emailed', { projectId });
        return reply(503, { ok: false, error: 'not_configured' });
    }

    try {
        await sendFormSubmissionEmail(getResendClient({ apiKey: env.RESEND_API_KEY }), {
            to: owner.email,
            siteName: owner.siteName,
            pageUrl: request.headers.get('referer'),
            fields: submission.fields,
            replyTo: submission.replyTo,
        });
    } catch (error) {
        console.error('[forms] Could not email a form submission', { projectId, error });
        return reply(502, { ok: false, error: 'send_failed' });
    }

    return reply(200, { ok: true }, submission.redirect);
}

/**
 * Shown to the site's visitor after a plain form post. It's the owner's visitors reading this, in
 * whatever language the site is in, so it stays short and neutral rather than using the app's
 * translations.
 */
function resultPage(ok: boolean, referer: string | null): string {
    const back = referer && /^https?:\/\//.test(referer) ? referer.replace(/"/g, '%22') : null;
    const title = ok ? 'Thank you! Your message was sent.' : 'Sorry, your message could not be sent. Please try again later.';
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ok ? 'Message sent' : 'Not sent'}</title></head>
<body style="font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center">
<div><p style="font-size:18px">${title}</p>${back ? `<p><a href="${back}">← Back to the site</a></p>` : ''}</div></body></html>`;
}
