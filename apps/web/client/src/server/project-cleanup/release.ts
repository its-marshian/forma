/**
 * What a project leaves running outside our database: the sandboxes its branches live in and
 * the addresses its site is published at. Kept free of server imports so it can be unit tested.
 */
export interface ProjectFootprint {
    projectId: string;
    sandboxIds: string[];
    liveUrls: string[];
}

export interface ReleaseDeps {
    /** Take a site offline at these addresses. */
    unpublish: (urls: string[]) => Promise<void>;
    /** Delete a sandbox and its files. */
    deleteSandbox: (sandboxId: string) => Promise<void>;
    log: (message: string) => void;
}

export interface ReleaseResult {
    unpublished: string[];
    deletedSandboxes: string[];
    failures: string[];
}

/**
 * Best effort: unpublish every live address, then delete every sandbox that no surviving
 * project still uses. One failure never stops the rest, so deleting a project or account always
 * goes ahead; failures are logged and returned for follow-up.
 */
export async function releaseProjectResources(
    footprints: ProjectFootprint[],
    deps: ReleaseDeps,
    /** Sandboxes still used by projects that are not being deleted. */
    sandboxesInUseElsewhere: ReadonlySet<string> = new Set(),
): Promise<ReleaseResult> {
    const result: ReleaseResult = { unpublished: [], deletedSandboxes: [], failures: [] };

    for (const footprint of footprints) {
        const urls = [...new Set(footprint.liveUrls)];
        if (urls.length === 0) continue;
        try {
            await deps.unpublish(urls);
            result.unpublished.push(...urls);
        } catch (error) {
            const message = `Could not unpublish project ${footprint.projectId}: ${errorMessage(error)}`;
            deps.log(message);
            result.failures.push(message);
        }
    }

    const sandboxIds = new Set(footprints.flatMap((footprint) => footprint.sandboxIds));
    for (const sandboxId of sandboxIds) {
        if (!sandboxId || sandboxesInUseElsewhere.has(sandboxId)) continue;
        try {
            await deps.deleteSandbox(sandboxId);
            result.deletedSandboxes.push(sandboxId);
        } catch (error) {
            const message = `Could not delete sandbox ${sandboxId}: ${errorMessage(error)}`;
            deps.log(message);
            result.failures.push(message);
        }
    }

    return result;
}

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}
