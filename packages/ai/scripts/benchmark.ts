/**
 * Design benchmark CLI. Calls no AI model and spends nothing; it manages prompts and scores.
 *
 *   bun run bench list [category]        the prompts
 *   bun run bench rubric [mobile]        the scoring rubric (mobile: how to read it for phone apps)
 *   bun run bench new <model> <judge>    start a run file in benchmark/runs/ to fill in
 *   bun run bench report <run>           averages for a run
 *   bun run bench compare <before> <after> [threshold]
 *
 * <run> is a file name in benchmark/runs/ (with or without .json) or a path.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
    BENCH_PROMPTS,
    compareRuns,
    CRITERION_IDS,
    promptFingerprint,
    rubricAsText,
    summarizeRun,
    validateRun,
    type BenchRun,
    type CriterionScores,
} from '../src/benchmark';
import {
    CREATE_MOBILE_APP_PROMPT,
    CREATE_NEW_PAGE_SYSTEM_PROMPT,
    DESIGN_REVIEW_PROMPT,
    MOBILE_APP_PROMPT,
    ONLOOK_INSTRUCTIONS,
    SYSTEM_PROMPT,
} from '../src/prompt/constants';
import { REVIEW_GUIDANCE } from '../src/tools/classes/review-design';

const RUNS_DIR = path.join(import.meta.dir, '..', 'benchmark', 'runs');

function currentPromptVersion(): string {
    return promptFingerprint(
        SYSTEM_PROMPT,
        CREATE_NEW_PAGE_SYSTEM_PROMPT,
        ONLOOK_INSTRUCTIONS,
        DESIGN_REVIEW_PROMPT,
        REVIEW_GUIDANCE,
        MOBILE_APP_PROMPT,
        CREATE_MOBILE_APP_PROMPT,
    );
}

function runPath(name: string): string {
    if (existsSync(name)) return name;
    return path.join(RUNS_DIR, name.endsWith('.json') ? name : `${name}.json`);
}

function loadRun(name: string): BenchRun {
    const run = JSON.parse(readFileSync(runPath(name), 'utf8')) as BenchRun;
    const problems = validateRun(run);
    if (problems.length) {
        console.error(`${name} has problems:\n  ${problems.join('\n  ')}`);
        process.exit(1);
    }
    return run;
}

function fail(message: string): never {
    console.error(message);
    process.exit(1);
}

const [command, ...args] = process.argv.slice(2);

switch (command) {
    case 'list': {
        const prompts = args[0] ? BENCH_PROMPTS.filter((prompt) => prompt.category === args[0]) : BENCH_PROMPTS;
        for (const prompt of prompts) {
            console.log(`${prompt.id.padEnd(14)} ${prompt.prompt}\n${''.padEnd(14)} must have: ${prompt.mustHave.join(', ')}`);
        }
        console.log(`\n${prompts.length} prompts · prompt version ${currentPromptVersion()}`);
        break;
    }
    case 'rubric':
        console.log(rubricAsText(args[0] === 'mobile' ? 'mobileApp' : 'website'));
        break;
    case 'new': {
        const [model, judge] = args;
        if (!model || !judge) fail('Usage: bench new <model> <judge>');
        const date = new Date().toISOString().slice(0, 10);
        const id = `${date}-${model.replace(/[^a-z0-9.-]+/gi, '-').toLowerCase()}`;
        const neutral = Object.fromEntries(CRITERION_IDS.map((criterion) => [criterion, 3])) as CriterionScores;
        const run: BenchRun = {
            id,
            createdAt: new Date().toISOString(),
            model,
            promptVersion: currentPromptVersion(),
            judge,
            results: BENCH_PROMPTS.map((prompt) => ({
                promptId: prompt.id,
                scores: { ...neutral },
                hardFailures: [],
                notes: '',
            })),
        };
        mkdirSync(RUNS_DIR, { recursive: true });
        const file = path.join(RUNS_DIR, `${id}.json`);
        if (existsSync(file)) fail(`${file} already exists`);
        writeFileSync(file, `${JSON.stringify(run, null, 4)}\n`);
        console.log(`Created ${file}. Every score starts at 3: replace them as you review each result.`);
        break;
    }
    case 'report': {
        if (!args[0]) fail('Usage: bench report <run>');
        const run = loadRun(args[0]);
        const summary = summarizeRun(run);
        console.log(`${run.id} · ${run.model} · prompts ${run.promptVersion} · judged by ${run.judge}`);
        if (run.promptVersion !== currentPromptVersion()) {
            console.log(`(prompts have changed since this run; current version ${currentPromptVersion()})`);
        }
        console.log(`\nOverall ${summary.overall}/100 over ${summary.scored} prompts`);
        console.log(`Hard failures in ${Math.round(summary.hardFailureRate * 100)}% of results`);
        console.log('\nBy category');
        for (const [category, score] of Object.entries(summary.byCategory)) console.log(`  ${category.padEnd(14)} ${score}`);
        console.log('\nBy criterion (1–5)');
        for (const [criterion, score] of Object.entries(summary.byCriterion)) console.log(`  ${criterion.padEnd(14)} ${score}`);
        if (summary.missing.length) console.log(`\nNot scored: ${summary.missing.join(', ')}`);
        break;
    }
    case 'compare': {
        const [before, after, threshold] = args;
        if (!before || !after) fail('Usage: bench compare <before> <after> [threshold]');
        const result = compareRuns(loadRun(before), loadRun(after), threshold ? Number(threshold) : undefined);
        console.log(`Overall change: ${result.overallDelta > 0 ? '+' : ''}${result.overallDelta}`);
        for (const [label, list] of [['Regressions', result.regressions], ['Improvements', result.improvements]] as const) {
            console.log(`\n${label} (${list.length})`);
            for (const change of list) {
                console.log(`  ${change.promptId.padEnd(14)} ${change.before} → ${change.after} (${change.delta > 0 ? '+' : ''}${change.delta})`);
            }
        }
        if (result.regressions.length) process.exitCode = 1;
        break;
    }
    default:
        console.log('Commands: list [category] · rubric · new <model> <judge> · report <run> · compare <before> <after> [threshold]');
}
