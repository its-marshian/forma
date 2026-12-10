import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * Guard against missing authorization. Every endpoint whose input names a project, branch,
 * conversation, frame, canvas, sandbox, message, deployment or record id must call one of the
 * verify*Access helpers (./project/helper.ts). An endpoint that is safe without one goes in
 * ALLOWED with the reason, so the exception is reviewed rather than silent.
 */
const ALLOWED: Record<string, string> = {
    'code.ts:applyDiff': 'The ids are telemetry labels only; it reads no stored data.',
    'project/invitation.ts:getWithoutToken': 'Opened from the invite link by the invitee; the token is removed.',
    'project/invitation.ts:accept': 'Needs the secret token and the invitee email to match the signed-in user.',
    'project/project.ts:hasAccess': 'Answers only whether the caller is a member, by their own user id.',
    'project/project.ts:getPreviewProjects': 'Rejects any userId other than the caller.',
    'project/sandbox.ts:previewUrl': 'Builds a URL from the id the caller already has; reads nothing.',
    'user/user-canvas.ts:get': 'Filters by the caller\'s own user id.',
};

const ID_KEY = /\b(projectId|branchId|conversationId|frameId|canvasId|sandboxId|messageId|deploymentId|invitationId|userId|id|ids)\b/;
const ROUTERS_DIR = import.meta.dir;

function routerFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) return routerFiles(full);
        return name.endsWith('.ts') && !name.endsWith('.test.ts') ? [full] : [];
    });
}

interface Endpoint {
    key: string;
    takesId: boolean;
    checksAccess: boolean;
}

/** Splits a router file into its endpoints (`name: protectedProcedure…` at router depth). */
function endpoints(file: string): Endpoint[] {
    const source = readFileSync(file, 'utf8');
    const relative = path.relative(ROUTERS_DIR, file).replaceAll('\\', '/');
    const starts = [...source.matchAll(/^ {4}(\w+): (protectedProcedure|publicProcedure|adminProcedure)/gm)];
    return starts.map((match, index) => {
        const body = source.slice(match.index, starts[index + 1]?.index ?? source.length);
        const input = body.match(/\.input\(([\s\S]*?)\)\s*\.(query|mutation)\(/)?.[1] ?? '';
        return {
            key: `${relative}:${match[1]}`,
            takesId: ID_KEY.test(input),
            checksAccess: /verify\w*Access\(/.test(body),
        };
    });
}

const all = routerFiles(ROUTERS_DIR).flatMap(endpoints);

describe('router access guard', () => {
    it('finds the routers', () => {
        expect(all.length).toBeGreaterThan(50);
    });

    it('checks access on every endpoint that takes an id', () => {
        const unchecked = all
            .filter((endpoint) => endpoint.takesId && !endpoint.checksAccess && !(endpoint.key in ALLOWED))
            .map((endpoint) => endpoint.key);
        expect(unchecked).toEqual([]);
    });

    it('never takes a whole update schema, which would let a request move a row to another owner', () => {
        // e.g. `.input(branchUpdateSchema)` accepts projectId and sandboxId: pick or omit fields instead.
        const bare = routerFiles(ROUTERS_DIR).flatMap((file) =>
            [...readFileSync(file, 'utf8').matchAll(/\.input\((\w+UpdateSchema)\)/g)].map(
                (match) => `${path.relative(ROUTERS_DIR, file).replaceAll('\\', '/')}:${match[1]}`,
            ),
        );
        // Pins the owner itself (userId is forced to the session user).
        expect(bare).toEqual(['user/user-settings.ts:userSettingsUpdateSchema']);
    });

    it('has no stale exceptions', () => {
        const keys = new Set(all.filter((endpoint) => endpoint.takesId && !endpoint.checksAccess).map((e) => e.key));
        expect(Object.keys(ALLOWED).filter((key) => !keys.has(key))).toEqual([]);
    });
});
