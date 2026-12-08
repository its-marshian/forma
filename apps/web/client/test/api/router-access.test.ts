import { beforeAll, describe, expect, it } from 'bun:test';
import { OUTSIDER, outsiderDb, sampleFor } from './outsider';

/**
 * Calls every real tRPC endpoint as a signed-in user who belongs to nothing, with ids that point
 * at someone else's records. Each endpoint that takes such an id must refuse, before writing
 * anything. The few that are safe to answer are listed with what they must return instead.
 */
const RECORD_ID = /^(projectId|branchId|conversationId|frameId|frameIds|canvasId|sandboxId|messageId|messageIds|deploymentId|invitationId|verificationId|domainId|id|ids|userId)$/;

const ACCESS_DENIED = /Unauthorized or not found|UNAUTHORIZED|FORBIDDEN|sent to|Not a member/i;

/** Safe without refusing: what each must return to an outsider. */
const ANSWERS: Record<string, (result: unknown) => void> = {
    // Only says whether the caller is a member.
    'project.hasAccess': (result) => expect(result).toBe(false),
    // Checks access, then reports any failure as a result instead of throwing.
    'project.captureScreenshot': (result) => expect((result as { success?: boolean })?.success).toBeFalsy(),
    // The invite-link page: no token in the answer.
    'invitation.getWithoutToken': (result) => expect((result as { token?: unknown })?.token ?? null).toBeNull(),
    // Builds a URL from the id given; reads nothing.
    'sandbox.previewUrl': () => undefined,
    // The ids are telemetry labels; the code to edit comes from the caller.
    'utils.applyDiff': () => undefined,
    // Filtered by the caller's own user id in the query (the stub does not filter).
    'userCanvas.get': () => undefined,
};

/** The caller's own row: they take a user id for the data's shape but always use the session's. */
const OWN_RECORD: Record<string, string> = {
    'user.upsert': 'Writes the row for ctx.user.id; input.id is ignored.',
    'user.settings.upsert': 'Writes settings for ctx.user.id; input.userId is overridden.',
};

type Procedure = { _def: { inputs: unknown[] } };
let router: { procedures: Record<string, Procedure>; caller: (db: unknown) => Record<string, unknown> };

beforeAll(async () => {
    const { appRouter, createCaller } = await import('@/server/api/root');
    router = {
        procedures: appRouter._def.procedures as unknown as Record<string, Procedure>,
        caller: (db) => createCaller({ db, user: OUTSIDER, supabase: {} } as never) as unknown as Record<string, unknown>,
    };
}, 60000);

function takesRecordId(input: unknown): boolean {
    if (!input || typeof input !== 'object') return false;
    return Object.entries(input).some(([key, value]) => RECORD_ID.test(key) || takesRecordId(value));
}

async function callAsOutsider(path: string) {
    const procedure = router.procedures[path]!;
    const input = procedure._def.inputs[0] ? sampleFor(procedure._def.inputs[0]) : undefined;
    const stub = outsiderDb();
    const fn = path
        .split('.')
        .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], router.caller(stub.db)) as (i: unknown) => Promise<unknown>;
    try {
        const result = await Promise.race([
            fn(input),
            new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), 3000)),
        ]);
        return { input, result, error: null, writes: stub.writes };
    } catch (error) {
        const e = error as { code?: string; message?: string };
        return { input, result: undefined, error: `${e.code ?? ''} ${e.message ?? ''}`, writes: stub.writes };
    }
}

describe('routers called by an outsider', () => {
    it('refuses every endpoint that takes someone else\'s record id', async () => {
        const failures: string[] = [];
        let checked = 0;
        for (const path of Object.keys(router.procedures)) {
            const procedure = router.procedures[path]!;
            const input = procedure._def.inputs[0] ? sampleFor(procedure._def.inputs[0]) : undefined;
            if (!takesRecordId(input) || path in OWN_RECORD) continue;
            checked++;
            const outcome = await callAsOutsider(path);
            if (outcome.error?.includes('BAD_REQUEST [')) {
                failures.push(`${path}: test input was rejected by validation, fix sampleFor`);
            } else if (outcome.writes.length) {
                failures.push(`${path}: wrote (${outcome.writes.join(', ')}) for an outsider`);
            } else if (path in ANSWERS) {
                if (outcome.error && !ACCESS_DENIED.test(outcome.error)) {
                    // Allowed to fail for other reasons (missing keys in tests), never to leak.
                    continue;
                }
                if (!outcome.error) ANSWERS[path]!(outcome.result);
            } else if (!outcome.error || !ACCESS_DENIED.test(outcome.error)) {
                failures.push(`${path}: expected an access error, got ${outcome.error ?? 'a result'}`);
            }
        }
        expect(checked).toBeGreaterThan(50);
        expect(failures).toEqual([]);
    }, 120000);
});
