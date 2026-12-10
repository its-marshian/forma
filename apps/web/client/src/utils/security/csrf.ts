/**
 * Cross-site request forgery guard for cookie-authenticated POST endpoints. Browsers send
 * `application/json` from another origin only after a CORS preflight, which those origins fail;
 * form posts and `text/plain` fetches skip the preflight but carry another content type.
 * Previews run on a sibling subdomain (same site, so SameSite=Lax cookies go along), which makes
 * this check matter: code in a sandbox can't drive the user's account.
 */
export function isJsonRequest(req: Request): boolean {
    const type = req.headers.get('content-type') ?? '';
    return /^application\/json\b/i.test(type.trim());
}

export function rejectNonJson(): Response {
    return new Response(JSON.stringify({ error: 'Expected a JSON request', code: 415 }), {
        status: 415,
        headers: { 'Content-Type': 'application/json' },
    });
}
