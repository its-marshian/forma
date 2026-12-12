import { afterEach, describe, expect, it, mock } from 'bun:test';

const FORM_URL = 'https://n8n.example.org/webhook/landing';
// Same shape as test/api/outsider.ts's env mock, plus the form settings.
const ENV: Record<string, string> = {
    NODE_ENV: 'test',
    N8N_LANDING_FORM_URL: FORM_URL,
    N8N_LANDING_FORM_HEADER_NAME: 'x-form-key',
    N8N_LANDING_FORM_HEADER_VALUE: 'test-key',
};
mock.module('@/env', () => ({ env: new Proxy({}, { get: (_t, key) => (typeof key === 'string' ? ENV[key] : undefined) }) }));

const { POST } = await import('../../src/app/api/email-capture/route');
const realFetch = globalThis.fetch;

afterEach(() => {
    globalThis.fetch = realFetch;
});

describe('email capture', () => {
    it('sends the name and email in the body, not the URL', async () => {
        const calls: { url: string; init?: RequestInit }[] = [];
        globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
            calls.push({ url: String(url), init });
            return new Response('{}', { status: 200 });
        }) as typeof fetch;

        const response = await POST(
            new Request('http://localhost/api/email-capture', {
                method: 'POST',
                body: JSON.stringify({ name: 'Ada', email: 'ada@example.org', utm_source: 'test' }),
            }),
        );

        expect(response.status).toBe(200);
        expect(calls).toHaveLength(1);
        const [call] = calls;
        expect(call!.url).toBe(FORM_URL);
        expect(call!.url).not.toContain('ada');
        expect(call!.init?.method).toBe('POST');
        expect(JSON.parse(String(call!.init?.body))).toEqual({ name: 'Ada', email: 'ada@example.org', utm_source: 'test' });
        expect((call!.init?.headers as Record<string, string>)['x-form-key']).toBe('test-key');
    });

    it('rejects a bad email without calling n8n', async () => {
        let called = false;
        globalThis.fetch = (async () => {
            called = true;
            return new Response('{}');
        }) as unknown as typeof fetch;
        const response = await POST(
            new Request('http://localhost/api/email-capture', { method: 'POST', body: JSON.stringify({ name: 'Ada', email: 'nope' }) }),
        );
        expect(response.status).toBe(400);
        expect(called).toBe(false);
    });
});
