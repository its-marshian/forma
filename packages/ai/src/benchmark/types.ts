/**
 * Design benchmark: a fixed set of prompts, a rubric to score what the AI builds for each, and a
 * run format so scores can be compared across prompt and model changes.
 */

export type BenchCategory =
    | 'landing'
    | 'localBusiness'
    | 'saasMarketing'
    | 'portfolio'
    | 'ecommerce'
    | 'dashboard'
    | 'webApp';

export interface BenchPrompt {
    /** Stable id; never reuse or rename, runs are keyed by it. */
    id: string;
    category: BenchCategory;
    kind: 'website' | 'webApp';
    /** Written the way a non-technical customer would type it. */
    prompt: string;
    /** Pages, sections or features a good result must include (checked for "completeness"). */
    mustHave: string[];
}

export type CriterionId =
    | 'layout'
    | 'hierarchy'
    | 'color'
    | 'content'
    | 'responsive'
    | 'completeness'
    | 'polish'
    | 'runtime';

export interface RubricCriterion {
    id: CriterionId;
    label: string;
    /** Relative weight; weights are normalised when scoring. */
    weight: number;
    /** What the critic looks at. */
    question: string;
    /** What a 1, 3 and 5 look like, so human and AI judges score the same way. */
    anchors: { 1: string; 3: string; 5: string };
}

/** 1 (poor) to 5 (excellent) per criterion. */
export type CriterionScores = Record<CriterionId, number>;

/** Problems found by automatic checks; any of these caps the prompt's score. */
export type HardFailure = 'buildFailed' | 'runtimeError' | 'blankPage' | 'horizontalOverflow' | 'missingPages';

export interface PromptResult {
    promptId: string;
    scores: CriterionScores;
    hardFailures: HardFailure[];
    /** Short critic notes, kept for reviewing regressions. */
    notes?: string;
}

export interface BenchRun {
    /** e.g. 2026-12-08-sonnet-5-5 */
    id: string;
    createdAt: string;
    model: string;
    /** Fingerprint of the system prompts used, from `promptFingerprint`. */
    promptVersion: string;
    /** Who scored it: a person, or the model used as the critic. */
    judge: string;
    results: PromptResult[];
}
