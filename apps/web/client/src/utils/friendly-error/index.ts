import posthog from 'posthog-js';
import { trackJourney } from '@/utils/analytics/journey';
import { classifyError, type FriendlyErrorKind } from './classify';

export { classifyError, type FriendlyErrorKind } from './classify';

type Translate = (kind: FriendlyErrorKind) => string;

/** English fallback, used only before the app's translations are registered. */
const FALLBACK: Record<FriendlyErrorKind, string> = {
    starting: 'Your site is still starting up. Wait a moment and try again.',
    offline: "Couldn't reach the server. Check your connection and try again.",
    timeout: 'That took too long. Try again.',
    signedOut: 'Your session has ended. Sign in again to continue.',
    limit: "You've reached your limit for now. Try again later or upgrade your plan.",
    notFound: "We couldn't find that. It may have been moved or deleted.",
    generic: 'Something went wrong. Try again.',
};

let translate: Translate | null = null;

/** Called once by `FriendlyErrors` in the root layout, so code outside React can use translations. */
export function registerErrorTranslator(fn: Translate | null) {
    translate = fn;
}

/**
 * Text to show a person instead of a raw error ("File system not initialized", stack traces…).
 * The detail is logged for us, never shown.
 */
export function friendlyError(error: unknown, context?: string): string {
    const kind = classifyError(error);
    console.error(context ? `[${context}]` : '[error]', error);
    try {
        posthog.captureException(error instanceof Error ? error : new Error(String(error)), {
            friendly_kind: kind,
            context,
        });
    } catch {
        // Telemetry is optional.
    }
    trackJourney('error_shown', { kind, context });
    return translate?.(kind) ?? FALLBACK[kind];
}
