/**
 * Picks "what to do next" suggestions from what the site already has (plan 2B item 9). No AI call:
 * the gaps are found by looking at the routes and the source, so it is free and instant.
 */

export type NextStepId =
    | 'build'
    | 'phoneIssues'
    | 'contactForm'
    | 'testimonials'
    | 'pricingPage'
    | 'aboutPage'
    | 'faq'
    | 'searchDetails'
    | 'premium'
    | 'animations'
    | 'friendlierCopy'
    | 'moreImages';

export interface SiteFacts {
    /** Page routes, e.g. ['/', '/about']. */
    routes: string[];
    /** The pages' and components' source, joined. */
    source: string;
    phoneIssues: number;
    /** The site title is still the Next.js starter's. */
    defaultTitle: boolean;
}

/** Always useful, so the list never runs dry. Rotated so repeat visits see something new. */
const EVERGREEN: NextStepId[] = ['premium', 'animations', 'friendlierCopy', 'moreImages'];

const STARTER_MARKERS = [/get started by editing/i, /to get started, edit the page\.tsx/i, /nextjs\.org\/docs/i];

const hasRoute = (routes: string[], pattern: RegExp) => routes.some((route) => pattern.test(route));

/** Gaps, most important first. */
function findGaps(facts: SiteFacts): NextStepId[] {
    if (STARTER_MARKERS.some((marker) => marker.test(facts.source))) return ['build'];
    const gaps: NextStepId[] = [];
    if (facts.phoneIssues > 0) gaps.push('phoneIssues');
    if (!/<form\b/i.test(facts.source)) gaps.push('contactForm');
    if (!/testimonial|review|what (our )?(customers|clients|people) say/i.test(facts.source)) gaps.push('testimonials');
    if (!hasRoute(facts.routes, /pric|plans|rates|menu/i) && !/pricing/i.test(facts.source)) gaps.push('pricingPage');
    if (!hasRoute(facts.routes, /about/i)) gaps.push('aboutPage');
    if (facts.defaultTitle) gaps.push('searchDetails');
    if (!/\bfaq\b|frequently asked/i.test(facts.source)) gaps.push('faq');
    return gaps;
}

/**
 * Up to `limit` suggestions: two gaps at most, then evergreen ideas. `skip` holds ones already
 * used this session; `turn` rotates the evergreen ones.
 */
export function pickNextSteps(facts: SiteFacts, { skip = [], turn = 0, limit = 3 }: { skip?: NextStepId[]; turn?: number; limit?: number } = {}): NextStepId[] {
    const gaps = findGaps(facts).filter((id) => !skip.includes(id));
    if (gaps[0] === 'build') return ['build'];
    const picked = gaps.slice(0, Math.min(2, limit));
    const evergreen = EVERGREEN.filter((id) => !skip.includes(id));
    for (let i = 0; picked.length < limit && i < evergreen.length; i++) {
        picked.push(evergreen[(turn + i) % evergreen.length]!);
    }
    // When every evergreen idea was used, more gaps are better than nothing.
    for (const id of gaps) if (picked.length < limit && !picked.includes(id)) picked.push(id);
    return picked;
}
