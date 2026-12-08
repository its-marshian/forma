import 'server-only';

import { deleteSandbox } from '@/server/sandbox-host';
import {
    branches,
    previewDomains,
    projectCustomDomains,
    projects,
    userProjects,
    type DrizzleDb,
} from '@onlook/db';
import { ProjectRole } from '@onlook/models';
import { and, eq, inArray, notInArray } from 'drizzle-orm';
import { deployFreestyle } from '../api/routers/publish/helpers/deploy';
import { releaseProjectResources, type ProjectFootprint, type ReleaseResult } from './release';

/** Sandboxes and live addresses for each project, read before its rows are deleted. */
async function collectFootprints(db: DrizzleDb, projectIds: string[]): Promise<ProjectFootprint[]> {
    const [branchRows, previewRows, customRows] = await Promise.all([
        db.select({ projectId: branches.projectId, sandboxId: branches.sandboxId })
            .from(branches)
            .where(inArray(branches.projectId, projectIds)),
        db.select({ projectId: previewDomains.projectId, fullDomain: previewDomains.fullDomain })
            .from(previewDomains)
            .where(inArray(previewDomains.projectId, projectIds)),
        db.select({ projectId: projectCustomDomains.projectId, fullDomain: projectCustomDomains.fullDomain })
            .from(projectCustomDomains)
            .where(inArray(projectCustomDomains.projectId, projectIds)),
    ]);

    return projectIds.map((projectId) => ({
        projectId,
        sandboxIds: branchRows.filter((row) => row.projectId === projectId).map((row) => row.sandboxId),
        liveUrls: [...previewRows, ...customRows]
            .filter((row) => row.projectId === projectId)
            .map((row) => row.fullDomain),
    }));
}

/** Sandboxes from this list that a project outside `projectIds` still points at. */
async function sandboxesUsedElsewhere(
    db: DrizzleDb,
    projectIds: string[],
    sandboxIds: string[],
): Promise<Set<string>> {
    if (sandboxIds.length === 0) return new Set();
    const rows = await db
        .select({ sandboxId: branches.sandboxId })
        .from(branches)
        .where(and(inArray(branches.sandboxId, sandboxIds), notInArray(branches.projectId, projectIds)));
    return new Set(rows.map((row) => row.sandboxId));
}

/**
 * Delete projects and everything they left running: unpublish their sites (preview and custom
 * domains), delete their sandboxes, then delete the rows (everything else cascades). Outside
 * resources are released best effort; a failure is logged and the rows are still deleted.
 */
export async function deleteProjectsWithResources(db: DrizzleDb, projectIds: string[]): Promise<ReleaseResult> {
    const ids = [...new Set(projectIds)];
    if (ids.length === 0) return { unpublished: [], deletedSandboxes: [], failures: [] };

    const footprints = await collectFootprints(db, ids);
    const inUse = await sandboxesUsedElsewhere(db, ids, footprints.flatMap((footprint) => footprint.sandboxIds));

    const result = await releaseProjectResources(
        footprints,
        {
            unpublish: async (urls) => {
                await deployFreestyle({ files: {}, urls, envVars: {} });
            },
            deleteSandbox,
            log: (message) => console.error(`[project-cleanup] ${message}`),
        },
        inUse,
    );

    await db.transaction(async (tx) => {
        await tx.delete(userProjects).where(inArray(userProjects.projectId, ids));
        await tx.delete(projects).where(inArray(projects.id, ids));
    });

    return result;
}

/** Projects this user owns. Shared projects owned by someone else are left alone. */
export async function listOwnedProjectIds(db: DrizzleDb, userId: string): Promise<string[]> {
    const rows = await db
        .select({ projectId: userProjects.projectId })
        .from(userProjects)
        .where(and(eq(userProjects.userId, userId), eq(userProjects.role, ProjectRole.OWNER)));
    return rows.map((row) => row.projectId);
}
