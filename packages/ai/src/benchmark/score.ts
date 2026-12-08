import { BENCH_PROMPTS } from './prompts';
import { CRITERION_IDS, HARD_FAILURE_CAP, RUBRIC } from './rubric';
import type { BenchCategory, BenchRun, CriterionScores, HardFailure, PromptResult } from './types';

const TOTAL_WEIGHT = RUBRIC.reduce((sum, criterion) => sum + criterion.weight, 0);

/** 0–100: weighted average of 1–5 scores, capped by the worst hard failure. */
export function scoreResult(scores: CriterionScores, hardFailures: HardFailure[] = []): number {
    const weighted = RUBRIC.reduce((sum, criterion) => {
        const value = scores[criterion.id];
        if (!Number.isFinite(value) || value < 1 || value > 5) {
            throw new Error(`Score for ${criterion.id} must be 1–5, got ${String(value)}`);
        }
        return sum + criterion.weight * value;
    }, 0);
    const score = ((weighted / TOTAL_WEIGHT - 1) / 4) * 100;
    const cap = Math.min(100, ...hardFailures.map((failure) => HARD_FAILURE_CAP[failure]));
    return round(Math.min(score, cap));
}

export interface RunSummary {
    runId: string;
    overall: number;
    byCategory: Partial<Record<BenchCategory, number>>;
    byCriterion: Partial<Record<keyof CriterionScores, number>>;
    hardFailureRate: number;
    scored: number;
    missing: string[];
}

/** Averages for a run, plus which benchmark prompts it has no result for. */
export function summarizeRun(run: BenchRun): RunSummary {
    const byPrompt = new Map(BENCH_PROMPTS.map((prompt) => [prompt.id, prompt]));
    const scored = run.results.filter((result) => byPrompt.has(result.promptId));
    const categoryScores = new Map<BenchCategory, number[]>();
    for (const result of scored) {
        const category = byPrompt.get(result.promptId)!.category;
        const list = categoryScores.get(category) ?? [];
        list.push(scoreResult(result.scores, result.hardFailures));
        categoryScores.set(category, list);
    }
    const byCriterion: RunSummary['byCriterion'] = {};
    for (const id of CRITERION_IDS) {
        byCriterion[id] = average(scored.map((result) => result.scores[id]));
    }
    const resultIds = new Set(run.results.map((result) => result.promptId));
    return {
        runId: run.id,
        overall: average(scored.map((result) => scoreResult(result.scores, result.hardFailures))),
        byCategory: Object.fromEntries(
            [...categoryScores].map(([category, scores]) => [category, average(scores)]),
        ),
        byCriterion,
        hardFailureRate: scored.length
            ? round(scored.filter((result) => result.hardFailures.length > 0).length / scored.length)
            : 0,
        scored: scored.length,
        missing: BENCH_PROMPTS.filter((prompt) => !resultIds.has(prompt.id)).map((prompt) => prompt.id),
    };
}

export interface PromptChange {
    promptId: string;
    before: number;
    after: number;
    delta: number;
}

/** Prompts scored in both runs whose score moved by at least `threshold` points. */
export function compareRuns(before: BenchRun, after: BenchRun, threshold = 10) {
    const beforeScores = new Map(before.results.map((result) => [result.promptId, resultScore(result)]));
    const changes: PromptChange[] = [];
    for (const result of after.results) {
        const previous = beforeScores.get(result.promptId);
        if (previous === undefined) continue;
        const current = resultScore(result);
        changes.push({ promptId: result.promptId, before: previous, after: current, delta: round(current - previous) });
    }
    const significant = changes.filter((change) => Math.abs(change.delta) >= threshold);
    return {
        overallDelta: round(summarizeRun(after).overall - summarizeRun(before).overall),
        regressions: significant.filter((change) => change.delta < 0).sort((a, b) => a.delta - b.delta),
        improvements: significant.filter((change) => change.delta > 0).sort((a, b) => b.delta - a.delta),
    };
}

/** Problems with a run file: unknown prompts, duplicates, scores out of range. */
export function validateRun(run: BenchRun): string[] {
    const known = new Set(BENCH_PROMPTS.map((prompt) => prompt.id));
    const seen = new Set<string>();
    const problems: string[] = [];
    for (const result of run.results) {
        if (!known.has(result.promptId)) problems.push(`Unknown prompt id: ${result.promptId}`);
        if (seen.has(result.promptId)) problems.push(`Duplicate result for ${result.promptId}`);
        seen.add(result.promptId);
        for (const id of CRITERION_IDS) {
            const value = result.scores?.[id];
            if (typeof value !== 'number' || value < 1 || value > 5) {
                problems.push(`${result.promptId}: ${id} must be 1–5`);
            }
        }
        for (const failure of result.hardFailures ?? []) {
            if (!(failure in HARD_FAILURE_CAP)) problems.push(`${result.promptId}: unknown hard failure ${failure}`);
        }
    }
    return problems;
}

/**
 * Short fingerprint of the prompts that shape generation, recorded with each run so a score
 * change can be traced to a prompt change. Not cryptographic.
 */
export function promptFingerprint(...prompts: string[]): string {
    let hash = 0x811c9dc5;
    for (const char of prompts.join('\u0000')) {
        hash ^= char.codePointAt(0)!;
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(16).padStart(8, '0');
}

function resultScore(result: PromptResult): number {
    return scoreResult(result.scores, result.hardFailures);
}

function average(values: number[]): number {
    return values.length ? round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
}

function round(value: number): number {
    return Math.round(value * 10) / 10;
}
