import { describe, expect, it } from 'bun:test';
import {
    BENCH_PROMPTS,
    compareRuns,
    HARD_FAILURE_CAP,
    MOBILE_HARD_FAILURES,
    rubricAsText,
    CRITERION_IDS,
    promptFingerprint,
    RUBRIC,
    scoreResult,
    summarizeRun,
    validateRun,
    type BenchRun,
    type CriterionScores,
} from '../src/benchmark';

const all = (value: number) => Object.fromEntries(CRITERION_IDS.map((id) => [id, value])) as CriterionScores;

function run(id: string, results: BenchRun['results']): BenchRun {
    return { id, createdAt: '2026-12-08T00:00:00Z', model: 'test', promptVersion: 'x', judge: 'test', results };
}

describe('benchmark prompts', () => {
    it('has 50–100 prompts with unique ids', () => {
        expect(BENCH_PROMPTS.length).toBeGreaterThanOrEqual(50);
        expect(BENCH_PROMPTS.length).toBeLessThanOrEqual(100);
        expect(new Set(BENCH_PROMPTS.map((prompt) => prompt.id)).size).toBe(BENCH_PROMPTS.length);
    });

    it('covers landing pages, dashboards and SaaS with at least 5 each', () => {
        for (const category of ['landing', 'dashboard', 'saasMarketing', 'webApp'] as const) {
            expect(BENCH_PROMPTS.filter((prompt) => prompt.category === category).length).toBeGreaterThanOrEqual(5);
        }
    });

    it('has at least 10 mobile app prompts, all built as mobile apps', () => {
        const mobile = BENCH_PROMPTS.filter((prompt) => prompt.category === 'mobileApp');
        expect(mobile.length).toBeGreaterThanOrEqual(10);
        expect(mobile.every((prompt) => prompt.kind === 'mobileApp')).toBe(true);
        expect(BENCH_PROMPTS.filter((prompt) => prompt.kind === 'mobileApp')).toEqual(mobile);
    });

    it('gives every prompt text and a completeness checklist', () => {
        for (const prompt of BENCH_PROMPTS) {
            expect(prompt.prompt.trim().length).toBeGreaterThan(10);
            expect(prompt.mustHave.length).toBeGreaterThanOrEqual(2);
        }
    });
});

describe('scoreResult', () => {
    it('maps all 1s to 0, all 5s to 100 and all 3s to 50', () => {
        expect(scoreResult(all(1))).toBe(0);
        expect(scoreResult(all(5))).toBe(100);
        expect(scoreResult(all(3))).toBe(50);
    });

    it('weights criteria', () => {
        const heavy = RUBRIC.reduce((max, criterion) => (criterion.weight > max.weight ? criterion : max));
        const light = RUBRIC.reduce((min, criterion) => (criterion.weight < min.weight ? criterion : min));
        expect(scoreResult({ ...all(3), [heavy.id]: 5 })).toBeGreaterThan(scoreResult({ ...all(3), [light.id]: 5 }));
    });

    it('caps the score on hard failures', () => {
        expect(scoreResult(all(5), ['horizontalOverflow'])).toBe(60);
        expect(scoreResult(all(5), ['horizontalOverflow', 'runtimeError'])).toBe(30);
        expect(scoreResult(all(5), ['buildFailed'])).toBe(0);
    });

    it('rejects scores outside 1–5', () => {
        expect(() => scoreResult({ ...all(3), layout: 6 })).toThrow();
    });
});

describe('runs', () => {
    const [first, second] = BENCH_PROMPTS;

    it('summarises a run and lists unscored prompts', () => {
        const summary = summarizeRun(
            run('a', [
                { promptId: first!.id, scores: all(5), hardFailures: [] },
                { promptId: second!.id, scores: all(3), hardFailures: ['runtimeError'] },
            ]),
        );
        expect(summary.overall).toBe(65);
        expect(summary.hardFailureRate).toBe(0.5);
        expect(summary.missing).toHaveLength(BENCH_PROMPTS.length - 2);
    });

    it('reports regressions and improvements past the threshold', () => {
        const before = run('a', [
            { promptId: first!.id, scores: all(4), hardFailures: [] },
            { promptId: second!.id, scores: all(3), hardFailures: [] },
        ]);
        const after = run('b', [
            { promptId: first!.id, scores: all(2), hardFailures: [] },
            { promptId: second!.id, scores: all(3), hardFailures: [] },
        ]);
        const result = compareRuns(before, after);
        expect(result.regressions.map((change) => change.promptId)).toEqual([first!.id]);
        expect(result.improvements).toEqual([]);
        expect(result.overallDelta).toBe(-25);
    });

    it('validates run files', () => {
        const problems = validateRun(
            run('a', [
                { promptId: 'nope', scores: all(3), hardFailures: [] },
                { promptId: first!.id, scores: { ...all(3), color: 0 }, hardFailures: [] },
                { promptId: first!.id, scores: all(3), hardFailures: [] },
            ]),
        );
        expect(problems).toHaveLength(3);
    });
});

describe('mobile rubric', () => {
    it('reads some criteria differently for phone apps and keeps the rest', () => {
        const web = rubricAsText();
        const mobile = rubricAsText('mobileApp');
        expect(mobile).not.toBe(web);
        expect(mobile).toContain('Expo Go');
        expect(web).not.toContain('Expo Go');
        const layout = RUBRIC.find((criterion) => criterion.id === 'layout')!;
        expect(mobile).toContain(layout.question);
    });

    it('caps mobile-only hard failures', () => {
        for (const failure of MOBILE_HARD_FAILURES) expect(HARD_FAILURE_CAP[failure]).toBeLessThan(100);
        expect(scoreResult(all(5), ['htmlElements'])).toBe(30);
    });
});

describe('promptFingerprint', () => {
    it('is stable and changes when a prompt changes', () => {
        expect(promptFingerprint('a', 'b')).toBe(promptFingerprint('a', 'b'));
        expect(promptFingerprint('a', 'b')).not.toBe(promptFingerprint('a', 'c'));
        expect(promptFingerprint('ab', 'c')).not.toBe(promptFingerprint('a', 'bc'));
    });
});
