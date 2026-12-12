import { branches, fromDbUser, projects, userProjects } from '@onlook/db';
import { ProjectRole } from '@onlook/models';
import { revokeSandboxSessions } from '@/server/sandbox-host';
import { TRPCError } from '@trpc/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { createTRPCRouter, protectedProcedure } from '../../trpc';
import { verifyProjectAccess } from './helper';

export const memberRouter = createTRPCRouter({
    list: protectedProcedure
        .input(
            z.object({
                projectId: z.string(),
            }),
        )
        .query(async ({ ctx, input }) => {
            await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
            const members = await ctx.db.query.userProjects.findMany({
                where: eq(userProjects.projectId, input.projectId),
                with: {
                    user: true,
                },
            });
            // TODO: Fix this later
            return members.map((member) => ({
                role: member.role,
                user: fromDbUser({
                    id: member.user.id,
                    email: member.user.email,
                    createdAt: new Date(),
                    updatedAt: new Date(),

                    // @ts-expect-error - TODO: Fix this later
                    firstName: member.user.firstName ?? '',
                    // @ts-expect-error - TODO: Fix this later
                    lastName: member.user.lastName ?? '',
                    // @ts-expect-error - TODO: Fix this later
                    displayName: member.user.displayName ?? '',
                    // @ts-expect-error - TODO: Fix this later
                    avatarUrl: member.user.avatarUrl ?? '',
                    // Other members' billing and GitHub ids are not theirs to see.
                    stripeCustomerId: null,
                    githubInstallationId: null,
                }),
            }));
        }),
    remove: protectedProcedure
        .input(z.object({ userId: z.string(), projectId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            // Members may leave; only the owner removes others; the owner can't be removed (a
            // project without its owner would have no one to bill or to manage it).
            await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
            const memberships = await ctx.db.query.userProjects.findMany({
                where: eq(userProjects.projectId, input.projectId),
            });
            const caller = memberships.find((m) => m.userId === ctx.user.id);
            const target = memberships.find((m) => m.userId === input.userId);
            if (!target) return true;
            if (target.role === ProjectRole.OWNER) {
                throw new TRPCError({ code: 'FORBIDDEN', message: "The project's owner can't be removed" });
            }
            if (input.userId !== ctx.user.id && caller?.role !== ProjectRole.OWNER) {
                throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the owner can remove other members' });
            }
            await ctx.db
                .delete(userProjects)
                .where(
                    and(
                        eq(userProjects.userId, input.userId),
                        eq(userProjects.projectId, input.projectId),
                    ),
                );

            // The removed member's browser still holds agent sessions for the project's sandboxes.
            const [projectBranches, project] = await Promise.all([
                ctx.db.query.branches.findMany({ where: eq(branches.projectId, input.projectId) }),
                ctx.db.query.projects.findFirst({ where: eq(projects.id, input.projectId) }),
            ]);
            const sandboxIds = new Set(projectBranches.map((b) => b.sandboxId));
            if (project?.sandboxId) sandboxIds.add(project.sandboxId);
            await revokeSandboxSessions([...sandboxIds]);

            return true;
        }),
});
