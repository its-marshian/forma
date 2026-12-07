import { protectedProcedure, publicProcedure, router } from '../trpc';

export const systemRouter = router({
    /** Unauthenticated liveness check (used by the platform to know the agent is up). */
    health: publicProcedure.query(() => ({ ok: true })),

    ping: protectedProcedure.query(() => ({ ok: true, time: Date.now() })),

    gitStatus: protectedProcedure.query(async ({ ctx }) => {
        const { output, exitCode } = await ctx.processes.run(
            'git status --porcelain=v1 --untracked-files=all',
            ctx.config.workspaceDir,
            30_000,
        );
        if (exitCode !== 0) {
            throw new Error(`git status failed: ${output.trim()}`);
        }
        const changedFiles = output
            .split('\n')
            .filter((line) => line.length > 3)
            .map((line) => {
                const file = line.slice(3);
                // renames look like "old -> new"; report the new path
                const arrow = file.indexOf(' -> ');
                return arrow === -1 ? file : file.slice(arrow + 4);
            });
        return { changedFiles };
    }),
});
