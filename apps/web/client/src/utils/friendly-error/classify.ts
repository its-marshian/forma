/** The kinds of failure a person can understand and act on (plan 2B item 6). */
export type FriendlyErrorKind = 'starting' | 'offline' | 'timeout' | 'signedOut' | 'limit' | 'notFound' | 'generic';

// Order matters: the first match wins, so the more specific kinds come first.
const PATTERNS: [FriendlyErrorKind, RegExp][] = [
    ['signedOut', /unauthori[sz]ed|not authenticated|jwt|session expired|\b401\b|forbidden|\b403\b/i],
    ['limit', /rate limit|too many requests|\b429\b|quota|usage limit|out of credits|no credits/i],
    ['offline', /failed to fetch|networkerror|network error|network request failed|econn|enotfound|offline|load failed/i],
    ['timeout', /timed? ?out|timeout|deadline/i],
    // The sandbox, its files or the preview are not connected yet (or the connection dropped).
    ['starting', /not initiali[sz]ed|sandbox|branch data|penpal|destroyed connection|file system|not connected/i],
    ['notFound', /not found|\b404\b|enoent|no such file/i],
];

/** Puts any thrown value in one of the kinds, from its message (and name). */
export function classifyError(error: unknown): FriendlyErrorKind {
    const text =
        error instanceof Error
            ? `${error.name} ${error.message}`
            : typeof error === 'string'
              ? error
              : (() => {
                    try {
                        return JSON.stringify(error) ?? '';
                    } catch {
                        return '';
                    }
                })();
    for (const [kind, pattern] of PATTERNS) {
        if (pattern.test(text)) return kind;
    }
    return 'generic';
}
