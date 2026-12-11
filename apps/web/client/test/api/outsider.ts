/**
 * Shared setup for calling the real tRPC routers as a signed-in user who is not a member of
 * anything: every record the database "finds" belongs to someone else's project.
 */
import { mock } from 'bun:test';

mock.module('server-only', () => ({}));
mock.module('@/env', () => ({ env: new Proxy({}, { get: (_t, key) => (key === 'NODE_ENV' ? 'test' : undefined) }) }));
mock.module('@onlook/db/src/client', () => ({ db: {} }));
mock.module('@/utils/supabase/server', () => ({ createClient: async () => ({}) }));
mock.module('@/utils/supabase/admin', () => ({ createAdminClient: () => ({}) }));

export const OUTSIDER = { id: '00000000-0000-4000-8000-00000000000a', email: 'outsider@example.org' };
const OTHER_PROJECT = '00000000-0000-4000-8000-0000000000b0';

/** A row that exists but belongs to another user's project. */
const OTHER_ROW = {
    id: '00000000-0000-4000-8000-0000000000c0',
    projectId: OTHER_PROJECT,
    canvasId: '00000000-0000-4000-8000-0000000000c1',
    branchId: '00000000-0000-4000-8000-0000000000c2',
    conversationId: '00000000-0000-4000-8000-0000000000c3',
    sandboxId: 'other-sandbox',
    userProjects: [],
    conversation: { projectId: OTHER_PROJECT },
    inviter: { id: '00000000-0000-4000-8000-0000000000d0', email: 'owner@example.org' },
    inviteeEmail: 'invitee@example.org',
    token: 'secret-token',
};

export interface StubDb {
    db: unknown;
    writes: string[];
}

const READS = new Set(['select', 'query']);

/** Reads see someone else's data; anything else (insert, update, delete, transaction) is recorded and fails. */
export function outsiderDb(): StubDb {
    const writes: string[] = [];
    const table = (name: string) => ({
        findFirst: async () => (name === 'projects' ? { id: OTHER_PROJECT, userProjects: [] } : { ...OTHER_ROW }),
        // The sandbox's owners (verifySandboxAccess lists them): someone else's project.
        findMany: async () =>
            name === 'branches' ? [{ ...OTHER_ROW }] : name === 'projects' ? [{ ...OTHER_ROW, id: OTHER_PROJECT }] : [],
    });
    const query = new Proxy({}, { get: (_t, name: string) => table(name) });
    const db = new Proxy(
        { query },
        {
            get(target, name: string) {
                if (name === 'query') return target.query;
                if (name === 'then') return undefined;
                return (..._args: unknown[]) => {
                    if (!READS.has(name)) writes.push(name);
                    throw new Error(`DB ${name} is not stubbed`);
                };
            },
        },
    );
    return { db, writes };
}

type ZodLike = { _zod: { def: Record<string, unknown> & { type: string } } };

/** A minimal valid value for a zod schema, with ids pointing at someone else's records. */
export function sampleFor(schema: unknown): unknown {
    const def = (schema as ZodLike)._zod.def;
    switch (def.type) {
        case 'object': {
            const shape = def.shape as Record<string, unknown>;
            return Object.fromEntries(Object.entries(shape).map(([key, value]) => [key, sampleFor(value)]));
        }
        case 'string': {
            const checks = ((def.checks as ZodLike[] | undefined) ?? []).map((check) => check._zod.def);
            const format =
                (def.format as string | undefined) ??
                (checks.find((check) => check.check === 'string_format')?.format as string | undefined);
            const minLength = checks.find((check) => check.check === 'min_length')?.minimum as number | undefined;
            if (minLength && minLength > OTHER_ROW.id.length) return 'x'.repeat(minLength);
            if (format === 'uuid' || format === 'guid') return OTHER_ROW.id;
            if (format === 'url') return 'https://example.com/';
            if (format === 'email') return 'someone@example.org';
            if (format === 'datetime') return new Date().toISOString();
            // A regex-checked string (e.g. a commit sha): the first stand-in value that fits.
            const patterns = checks
                .filter((check) => check.format === 'regex')
                .map((check) => check.pattern as RegExp);
            if (patterns.length > 0) {
                const candidates = [OTHER_ROW.id, '0'.repeat(40), '1', 'main'];
                return candidates.find((value) => patterns.every((pattern) => pattern.test(value))) ?? OTHER_ROW.id;
            }
            return OTHER_ROW.id;
        }
        case 'number':
        case 'int':
            return 1;
        case 'boolean':
            return false;
        case 'bigint':
            return BigInt(1);
        case 'date':
            return new Date();
        case 'enum':
            return Object.values(def.entries as Record<string, unknown>)[0];
        case 'literal':
            return (def.values as unknown[])[0];
        case 'array':
            return [sampleFor(def.element)];
        case 'optional':
        case 'nullable':
        case 'default':
        case 'prefault':
        case 'readonly':
        case 'catch':
        case 'nonoptional':
            return sampleFor(def.innerType);
        case 'union':
            return sampleFor((def.options as unknown[])[0]);
        case 'record':
            return {};
        case 'pipe':
            return sampleFor(def.in);
        case 'lazy':
            return sampleFor((def.getter as () => unknown)());
        default:
            return {};
    }
}
