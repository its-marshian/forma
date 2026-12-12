import posthog from 'posthog-js';

/**
 * The non-designer's path from brief to published site (plan 2B item 10). Each step is its own
 * PostHog event, `journey_<step>`, so a funnel shows where people stall; pair it with the
 * session recordings from user tests.
 */
export type JourneyStep =
    | 'brief_submitted'
    | 'editor_ready'
    | 'tour_finished'
    | 'tour_skipped'
    | 'suggestion_clicked'
    | 'section_added'
    | 'ai_change_undone'
    | 'version_restored'
    | 'brand_applied'
    | 'phone_fix_requested'
    | 'site_details_saved'
    | 'publish_started'
    | 'publish_failed'
    | 'domain_wizard_step'
    | 'error_shown';

type Props = Record<string, string | number | boolean | null | undefined>;

export function trackJourney(step: JourneyStep, props: Props = {}): void {
    try {
        posthog.capture(`journey_${step}`, props);
    } catch {
        // Analytics must never break the editor.
    }
}
