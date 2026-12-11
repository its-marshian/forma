import { env } from '@/env';
import { previewDomains, projects, toDomainInfoFromPreview, type DrizzleDb } from '@onlook/db';
import { getValidSubdomain } from '@onlook/utility';
import { TRPCError } from '@trpc/server';
import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../../trpc';
import { assertPublishingEnabled } from '../publish/guard';
import { verifyProjectAccess } from '../project/helper';
import { siteNameCandidates, siteNameProblem, toSiteName } from '@/utils/site-name';

export const previewRouter = createTRPCRouter({
    get: protectedProcedure.input(z.object({
        projectId: z.string(),
    })).query(async ({ ctx, input }) => {
        await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
        const preview = await ctx.db.query.previewDomains.findFirst({
            where: eq(previewDomains.projectId, input.projectId),
        });
        return preview ? toDomainInfoFromPreview(preview) : null;
    }),
    /** A readable address for the project, from its name, that no other project has. */
    suggestName: protectedProcedure.input(z.object({
        projectId: z.string(),
    })).query(async ({ ctx, input }) => {
        await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
        const project = await ctx.db.query.projects.findFirst({ where: eq(projects.id, input.projectId) });
        for (const name of siteNameCandidates(project?.name ?? '', input.projectId)) {
            if (await isNameFree(ctx.db, name, input.projectId)) return { name, hostingDomain: hostingDomain() };
        }
        return { name: null, hostingDomain: hostingDomain() };
    }),
    /** Whether a name the person typed can be their address. */
    checkName: protectedProcedure.input(z.object({
        projectId: z.string(),
        name: z.string().max(200),
    })).query(async ({ ctx, input }) => {
        await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
        const name = toSiteName(input.name);
        const problem = siteNameProblem(name);
        if (problem) return { name, problem };
        return { name, problem: (await isNameFree(ctx.db, name, input.projectId)) ? null : ('taken' as const) };
    }),
    create: protectedProcedure.input(z.object({
        projectId: z.string(),
        /** The address name the person chose; defaults to one made from the project name. */
        name: z.string().max(200).optional(),
    })).mutation(async ({ ctx, input }) => {
        await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
        assertPublishingEnabled();
        const base = hostingDomain();
        if (!base) {
            throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Publishing is not set up: NEXT_PUBLIC_HOSTING_DOMAIN is missing' });
        }

        let name: string | null = null;
        if (input.name) {
            name = toSiteName(input.name);
            const problem = siteNameProblem(name);
            if (problem) throw new TRPCError({ code: 'BAD_REQUEST', message: `Invalid site name (${problem})` });
            if (!(await isNameFree(ctx.db, name, input.projectId))) {
                throw new TRPCError({ code: 'CONFLICT', message: `Site name ${name} is already taken` });
            }
        } else {
            const project = await ctx.db.query.projects.findFirst({ where: eq(projects.id, input.projectId) });
            for (const candidate of siteNameCandidates(project?.name ?? '', input.projectId)) {
                if (await isNameFree(ctx.db, candidate, input.projectId)) {
                    name = candidate;
                    break;
                }
            }
            // Both readable names taken: fall back to the project id, which is always unique.
            name ??= getValidSubdomain(input.projectId);
        }
        const domain = `${name}.${base}`;

        // One address per project: choosing a new name before publishing replaces the old one.
        const current = await ctx.db.query.previewDomains.findFirst({
            where: eq(previewDomains.projectId, input.projectId),
        });
        const [preview] = current
            ? await ctx.db
                  .update(previewDomains)
                  .set({ fullDomain: domain, updatedAt: new Date() })
                  .where(eq(previewDomains.id, current.id))
                  .returning({ fullDomain: previewDomains.fullDomain })
            : await ctx.db
                  .insert(previewDomains)
                  .values({ fullDomain: domain, projectId: input.projectId })
                  .returning({ fullDomain: previewDomains.fullDomain });

        if (!preview) {
            throw new TRPCError({
                code: 'BAD_REQUEST',
                message: 'Failed to create preview domain, no preview domain returned',
            });
        }

        return {
            domain: preview.fullDomain,
        };
    }),
});

function hostingDomain(): string | null {
    return env.NEXT_PUBLIC_HOSTING_DOMAIN || null;
}

/** True when no other project uses this name as its address. */
async function isNameFree(db: DrizzleDb, name: string, projectId: string): Promise<boolean> {
    const base = hostingDomain();
    if (!base) return true;
    const existing = await db.query.previewDomains.findFirst({
        where: and(eq(previewDomains.fullDomain, `${name}.${base}`), ne(previewDomains.projectId, projectId)),
    });
    return !existing;
}
