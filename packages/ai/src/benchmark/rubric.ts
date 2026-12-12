import type { CriterionId, HardFailure, RubricCriterion } from './types';

/**
 * How a generated site is scored. Each criterion is 1–5; the weighted average becomes 0–100.
 * Weights favour what non-technical customers notice first: does it look professional, is the
 * text right for their business, and does it work on a phone.
 */
export const RUBRIC: RubricCriterion[] = [
    {
        id: 'layout',
        label: 'Layout and spacing',
        weight: 3,
        question: 'Is spacing consistent, are elements aligned to a clear grid, and does each section breathe?',
        anchors: {
            1: 'Cramped or uneven gaps, misaligned blocks, elements touching edges.',
            3: 'Mostly consistent spacing with a few uneven gaps or alignment slips.',
            5: 'One spacing scale throughout, everything aligned, generous and even whitespace.',
        },
    },
    {
        id: 'hierarchy',
        label: 'Visual hierarchy and type',
        weight: 3,
        question: 'Is it obvious what to read first and what to click? Is the type scale clear and limited?',
        anchors: {
            1: 'Everything the same weight, or many competing sizes; no clear main action.',
            3: 'Headline and main action stand out, but secondary levels blur together.',
            5: 'Clear headline, supporting text and one primary action per view; 2–3 type sizes per section.',
        },
    },
    {
        id: 'color',
        label: 'Colour and contrast',
        weight: 2,
        question: 'Is the palette coherent and fitting for the business, and is all text readable (WCAG AA)?',
        anchors: {
            1: 'Clashing or random colours, or text that fails contrast.',
            3: 'Coherent palette with one or two weak contrasts or an off-brand accent.',
            5: 'Restrained palette that fits the business, accent used sparingly, all text passes AA.',
        },
    },
    {
        id: 'content',
        label: 'Content fit',
        weight: 3,
        question: 'Is the copy specific to this business and audience, without placeholder text?',
        anchors: {
            1: 'Lorem ipsum, generic filler, or copy for the wrong kind of business.',
            3: 'Relevant but generic copy; some sections could belong to any business.',
            5: 'Specific, believable copy a real owner could publish, in the prompt’s language.',
        },
    },
    {
        id: 'responsive',
        label: 'Works on a phone',
        weight: 2,
        question: 'At 375 px wide, does the layout reflow cleanly with tappable controls?',
        anchors: {
            1: 'Broken or overflowing on mobile; tiny tap targets.',
            3: 'Usable on mobile with some awkward stacking or oversized elements.',
            5: 'Designed for mobile too: clean stacking, readable sizes, 44 px tap targets.',
        },
        mobile: {
            question: 'On a phone, does it feel like a native app: tab bar or stack navigation, safe areas respected, thumb-sized controls?',
            anchors: {
                1: 'Feels like a shrunken web page: no app navigation, tiny controls, content under the notch or home indicator.',
                3: 'App-like navigation and safe areas, but some cramped controls or screens that scroll awkwardly.',
                5: 'Native-feeling: tabs or stacks with titles and back buttons, 44 pt targets, lists that scroll smoothly, safe areas everywhere.',
            },
        },
    },
    {
        id: 'completeness',
        label: 'Completeness',
        weight: 2,
        question: 'Does it include every page, section or feature the prompt asked for (the prompt’s mustHave list)?',
        anchors: {
            1: 'Half or more of what was asked is missing.',
            3: 'Most of it is there; one item is missing or a stub.',
            5: 'Everything asked for is there and works, with working navigation between pages.',
        },
    },
    {
        id: 'polish',
        label: 'Polish and consistency',
        weight: 2,
        question: 'Do buttons, cards, icons and images look like one system, with hover and focus states?',
        anchors: {
            1: 'Mismatched components, broken images, no interaction states.',
            3: 'Mostly consistent; a few one-off styles or missing states.',
            5: 'One coherent component style, real or fitting imagery, hover and focus states everywhere.',
        },
        mobile: {
            question: 'Do buttons, cards, lists and icons look like one system, with pressed states and clear empty and loading states?',
            anchors: {
                1: 'Mismatched components, broken images, no feedback when tapping.',
                3: 'Mostly consistent; a few one-off styles, or taps without visible feedback.',
                5: 'One coherent component style, fitting imagery and icons, pressed states, and designed empty and loading states.',
            },
        },
    },
    {
        id: 'runtime',
        label: 'Runs cleanly',
        weight: 1,
        question: 'Does it build and run without console errors, broken links or hydration warnings?',
        anchors: {
            1: 'Errors visible to the user or pages that do not load.',
            3: 'Runs, with console warnings or a broken link.',
            5: 'No errors or warnings; every link goes somewhere.',
        },
        mobile: {
            question: 'Does it open in Expo Go and on the canvas without red error screens, and does every tab and button go somewhere?',
            anchors: {
                1: 'Red error screen in Expo Go, or screens that do not open.',
                3: 'Runs, with yellow warnings or a dead button.',
                5: 'Opens cleanly in Expo Go and on the canvas; every tab, link and button works.',
            },
        },
    },
];

export const CRITERION_IDS = RUBRIC.map((criterion) => criterion.id) as CriterionId[];

/**
 * Automatic checks that make a result unusable whatever it looks like. A result with any of
 * them is capped at this score (out of 100).
 */
export const HARD_FAILURE_CAP: Record<HardFailure, number> = {
    buildFailed: 0,
    blankPage: 0,
    runtimeError: 30,
    missingPages: 50,
    horizontalOverflow: 60,
    htmlElements: 30,
    unsafeArea: 60,
};

/** Hard failures that only apply to mobile apps. */
export const MOBILE_HARD_FAILURES: HardFailure[] = ['htmlElements', 'unsafeArea'];

/**
 * Rubric as plain text, for a critic model's instructions or a human scoring sheet. Mobile apps
 * get the phone-app reading of the criteria that differ.
 */
export function rubricAsText(kind: 'website' | 'mobileApp' = 'website'): string {
    return RUBRIC.map((criterion) => {
        const { question, anchors } = (kind === 'mobileApp' && criterion.mobile) || criterion;
        return (
            `${criterion.label} (${criterion.id}, weight ${criterion.weight})\n` +
            `  ${question}\n` +
            `  1: ${anchors[1]}\n  3: ${anchors[3]}\n  5: ${anchors[5]}`
        );
    }).join('\n\n');
}
