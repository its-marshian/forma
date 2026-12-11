import 'server-only';

import { env } from '@/env';
import { CodeProvider, CodesandboxProvider, type LatheAgentSession } from '@onlook/code-provider';
import type { CodesandboxCreateSessionOutput } from '@onlook/code-provider/src/providers/codesandbox';
import { DAYTONA_EXPO_SNAPSHOT, DAYTONA_NEXTJS_SNAPSHOT, DaytonaProvider } from '@onlook/code-provider/src/providers/daytona';
import { getSandboxPreviewUrl, SandboxTemplates, Templates } from '@onlook/constants';
import { shortenUuid } from '@onlook/utility/src/id';

/**
 * One place that decides which host a sandbox lives on.
 *
 * - New sandboxes go to Daytona whenever DAYTONA_API_KEY is set (CodeSandbox otherwise).
 * - Daytona sandbox ids are UUIDs; CodeSandbox ids are short slugs. Existing CodeSandbox
 *   projects keep working as long as CSB_API_KEY is set, so no data migration is needed.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isDaytonaSandbox(sandboxId: string): boolean {
    return UUID_RE.test(sandboxId);
}

export function daytonaEnabled(): boolean {
    return Boolean(env.DAYTONA_API_KEY);
}

const TEMPLATE_IDS = new Set(Object.values(SandboxTemplates).map((template) => template.id));
const BLANK_TEMPLATE_ID = SandboxTemplates[Templates.BLANK].id;
const EXPO_TEMPLATE_ID = SandboxTemplates[Templates.EXPO].id;

export type SandboxSession =
    | { provider: CodeProvider.Daytona; session: LatheAgentSession }
    | { provider: CodeProvider.CodeSandbox; session: CodesandboxCreateSessionOutput };

export interface CreateSandboxInput {
    /** A template id from `SandboxTemplates`, or the id of an existing sandbox to copy. */
    sourceId: string;
    title?: string;
    description?: string;
    tags?: string[];
}

/** Create a sandbox from a template, or copy an existing sandbox (fork/branch). */
export async function createSandbox(input: CreateSandboxInput): Promise<{ sandboxId: string }> {
    const fromTemplate = TEMPLATE_IDS.has(input.sourceId) || input.sourceId === DAYTONA_NEXTJS_SNAPSHOT;

    if (daytonaEnabled() && (fromTemplate || isDaytonaSandbox(input.sourceId))) {
        if (isDaytonaSandbox(input.sourceId)) {
            const { id } = await DaytonaProvider.forkProject(input.sourceId);
            return { sandboxId: id };
        }
        const { id } = await DaytonaProvider.createProject({
            source: input.sourceId === BLANK_TEMPLATE_ID ? 'blank' : 'template',
            id: input.sourceId === EXPO_TEMPLATE_ID ? DAYTONA_EXPO_SNAPSHOT : DAYTONA_NEXTJS_SNAPSHOT,
            title: input.title,
            tags: input.tags,
        });
        return { sandboxId: id };
    }

    // Copying a project that still lives on CodeSandbox (or Daytona isn't configured).
    if (input.sourceId === EXPO_TEMPLATE_ID) {
        throw new Error('DAYTONA_API_KEY is required to create mobile apps');
    }
    if (isDaytonaSandbox(input.sourceId)) {
        throw new Error('DAYTONA_API_KEY is required to copy a Daytona sandbox');
    }
    const { id } = await CodesandboxProvider.createProject({
        source: 'template',
        id: input.sourceId,
        title: input.title,
        description: input.description,
        tags: input.tags,
    });
    return { sandboxId: id };
}

/** A sandbox holding a clone of a repository: a website (Next.js) or a mobile app (Expo). */
export async function createSandboxFromGit(input: {
    repoUrl: string;
    branch: string;
    mobileApp?: boolean;
    /** Reads a private repository; never part of `repoUrl`. */
    token?: string;
    /** Folder of the app inside the repository, for monorepos ('' or omitted: the top). */
    appPath?: string;
}): Promise<{ sandboxId: string; port: number }> {
    const port = SandboxTemplates[input.mobileApp ? Templates.EXPO : Templates.EMPTY_NEXTJS].port;
    if (daytonaEnabled()) {
        const { id } = await DaytonaProvider.createProjectFromGit({
            repoUrl: input.repoUrl,
            branch: input.branch,
            snapshot: input.mobileApp ? DAYTONA_EXPO_SNAPSHOT : DAYTONA_NEXTJS_SNAPSHOT,
            token: input.token,
            appPath: input.appPath,
        });
        return { sandboxId: id, port };
    }
    if (input.mobileApp || input.token || input.appPath) {
        throw new Error('DAYTONA_API_KEY is required to import mobile apps, private repositories and apps in folders');
    }
    const { id } = await CodesandboxProvider.createProjectFromGit({ repoUrl: input.repoUrl, branch: input.branch });
    return { sandboxId: id, port };
}

export async function getPreviewUrl(sandboxId: string, port = 3000): Promise<string> {
    if (isDaytonaSandbox(sandboxId)) {
        return DaytonaProvider.getPreviewUrl(sandboxId, port);
    }
    return getSandboxPreviewUrl(sandboxId, port);
}

/** Wake the sandbox and return what the browser needs to connect to it. */
export async function startSandboxSession(sandboxId: string, userId: string): Promise<SandboxSession> {
    if (isDaytonaSandbox(sandboxId)) {
        return { provider: CodeProvider.Daytona, session: await DaytonaProvider.getSession(sandboxId) };
    }
    const provider = new CodesandboxProvider({ sandboxId, userId });
    await provider.initialize({});
    try {
        const session = await provider.createSession({ args: { id: shortenUuid(userId, 20) } });
        return { provider: CodeProvider.CodeSandbox, session };
    } finally {
        await provider.destroy().catch(() => {});
    }
}

/** Put an idle sandbox to sleep (Daytona: stop; CodeSandbox: hibernate). */
export async function pauseSandbox(sandboxId: string): Promise<void> {
    if (isDaytonaSandbox(sandboxId)) {
        await DaytonaProvider.stopSandbox(sandboxId);
        return;
    }
    const provider = new CodesandboxProvider({ sandboxId });
    await provider.initialize({});
    try {
        await provider.pauseProject({});
    } finally {
        await provider.destroy().catch(() => {});
    }
}

/** Shut a sandbox down (Daytona: stop — it auto-archives later; CodeSandbox: shutdown). */
export async function stopSandbox(sandboxId: string): Promise<void> {
    if (isDaytonaSandbox(sandboxId)) {
        await DaytonaProvider.stopSandbox(sandboxId);
        return;
    }
    const provider = new CodesandboxProvider({ sandboxId });
    await provider.initialize({});
    try {
        await provider.stopProject({});
    } finally {
        await provider.destroy().catch(() => {});
    }
}

/** Make every agent session handed out for these sandboxes stop working (Daytona only). */
export async function revokeSandboxSessions(sandboxIds: string[]): Promise<void> {
    await Promise.all(
        sandboxIds.filter(isDaytonaSandbox).map((id) =>
            DaytonaProvider.revokeSessions(id).catch((error: unknown) => {
                console.error(`Could not revoke sessions for sandbox ${id}`, error);
            }),
        ),
    );
}

/** Mobile apps: put the project's name and store IDs in `app.json` (Daytona sandboxes only). */
export async function nameExpoApp(sandboxId: string, projectName: string): Promise<void> {
    if (!isDaytonaSandbox(sandboxId)) return;
    await DaytonaProvider.nameExpoApp(sandboxId, projectName);
}

/**
 * Remove a sandbox for good, with its files (Daytona: delete). CodeSandbox has no delete in
 * our SDK, so legacy sandboxes are shut down instead. Template sandboxes are never touched.
 */
export async function deleteSandbox(sandboxId: string): Promise<void> {
    if (TEMPLATE_IDS.has(sandboxId)) return;
    if (isDaytonaSandbox(sandboxId)) {
        await DaytonaProvider.deleteSandbox(sandboxId);
        return;
    }
    await stopSandbox(sandboxId);
}

/**
 * Server-side connection to a sandbox (used by publishing to read/build files).
 * Returns a provider with the full file/command API, whichever host the sandbox is on.
 */
export async function connectToSandbox(sandboxId: string, userId?: string) {
    if (isDaytonaSandbox(sandboxId)) {
        const provider = new DaytonaProvider({ sandboxId, getSession: (id) => DaytonaProvider.getSession(id) });
        await provider.initialize({});
        return provider;
    }
    const provider = new CodesandboxProvider({ sandboxId, userId, initClient: true });
    await provider.initialize({});
    return provider;
}
