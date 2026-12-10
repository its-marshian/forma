/**
 * What users cost: AI messages, tokens and sandbox time per active user over the last N days.
 * For pricing plans from real data (plan.md, Milestone 6).
 *
 *   bun --env-file=../../apps/web/client/.env scripts/usage-report.ts [days=30]
 *       [--input=<$ per 1M input tokens>] [--cached=<$ per 1M cached input tokens>]
 *       [--output=<$ per 1M output tokens>] [--sandbox=<$ per sandbox hour>]
 *
 * Prices are optional; with them the report adds an estimated cost. User ids are shortened.
 */
import { and, eq, gte, sql } from 'drizzle-orm';
import { UsageType } from '@onlook/models';
import { db } from '../src/client';
import { aiUsageRecords, sandboxUsageRecords, usageRecords } from '../src/schema';

const IDLE_TAIL_HOURS = 15 / 60; // Daytona auto-stop after the editor closes (sandbox-sessions.ts)

const args = process.argv.slice(2);
const days = Number(args.find((a) => /^\d+$/.test(a)) ?? 30);
const price = (name: string): number | null => {
    const value = args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
    return value === undefined ? null : Number(value);
};
const prices = { input: price('input'), cached: price('cached'), output: price('output'), sandbox: price('sandbox') };
const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

interface Row {
    messages: number;
    requests: number;
    input: number;
    cached: number;
    output: number;
    sandboxHours: number;
}
const rows = new Map<string, Row>();
const row = (userId: string): Row => {
    let r = rows.get(userId);
    if (!r) {
        r = { messages: 0, requests: 0, input: 0, cached: 0, output: 0, sandboxHours: 0 };
        rows.set(userId, r);
    }
    return r;
};

for (const m of await db
    .select({ userId: usageRecords.userId, count: sql<number>`count(*)::int` })
    .from(usageRecords)
    .where(and(gte(usageRecords.timestamp, since), eq(usageRecords.type, UsageType.MESSAGE)))
    .groupBy(usageRecords.userId)) {
    row(m.userId).messages = m.count;
}

for (const a of await db
    .select({
        userId: aiUsageRecords.userId,
        requests: sql<number>`count(*)::int`,
        input: sql<string>`coalesce(sum(${aiUsageRecords.inputTokens}), 0)`,
        cached: sql<string>`coalesce(sum(${aiUsageRecords.cachedInputTokens}), 0)`,
        output: sql<string>`coalesce(sum(${aiUsageRecords.outputTokens}), 0)`,
    })
    .from(aiUsageRecords)
    .where(gte(aiUsageRecords.createdAt, since))
    .groupBy(aiUsageRecords.userId)) {
    Object.assign(row(a.userId), {
        requests: a.requests,
        input: Number(a.input),
        cached: Number(a.cached),
        output: Number(a.output),
    });
}

for (const s of await db
    .select({
        userId: sandboxUsageRecords.userId,
        sessions: sql<number>`count(*)::int`,
        seconds: sql<string>`coalesce(sum(extract(epoch from ${sandboxUsageRecords.lastSeenAt} - ${sandboxUsageRecords.startedAt})), 0)`,
    })
    .from(sandboxUsageRecords)
    .where(gte(sandboxUsageRecords.startedAt, since))
    .groupBy(sandboxUsageRecords.userId)) {
    row(s.userId).sandboxHours = Number(s.seconds) / 3600 + s.sessions * IDLE_TAIL_HOURS;
}

const cost = (r: Row): number | null => {
    if (prices.input === null || prices.output === null) return null;
    const uncached = Math.max(0, r.input - r.cached);
    const ai =
        (uncached * prices.input + r.cached * (prices.cached ?? prices.input) + r.output * prices.output) / 1_000_000;
    return ai + (prices.sandbox === null ? 0 : r.sandboxHours * prices.sandbox);
};

const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const table = [...rows.entries()]
    .map(([userId, r]) => {
        const c = cost(r);
        return {
            user: userId.slice(0, 8),
            messages: r.messages,
            requests: r.requests,
            'input tok': fmt(r.input),
            'cached tok': fmt(r.cached),
            'output tok': fmt(r.output),
            'sandbox h': r.sandboxHours.toFixed(1),
            ...(c === null ? {} : { 'cost $': c.toFixed(2) }),
        };
    })
    .sort((a, b) => b.messages - a.messages);

console.log(`Usage over the last ${days} days (${rows.size} active users)`);
console.table(table);
if (rows.size > 0) {
    const all = [...rows.values()];
    const avg = (f: (r: Row) => number) => all.reduce((t, r) => t + f(r), 0) / rows.size;
    console.log('Per active user (average):');
    console.log(`  messages ${avg((r) => r.messages).toFixed(1)}`);
    console.log(`  tokens   ${fmt(avg((r) => r.input))} in, ${fmt(avg((r) => r.output))} out`);
    console.log(`  sandbox  ${avg((r) => r.sandboxHours).toFixed(1)} h (incl. ${IDLE_TAIL_HOURS * 60} min auto-stop per session)`);
    if (prices.input !== null && prices.output !== null) {
        console.log(`  cost     $${avg((r) => cost(r) ?? 0).toFixed(2)}`);
    }
}
process.exit(0);
