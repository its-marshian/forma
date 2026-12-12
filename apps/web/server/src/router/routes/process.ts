import { z } from 'zod';
import { protectedProcedure, router } from '../trpc';

export const processRouter = router({
    /** Run a command to completion (used by the AI agent's terminal tool and by `ping`). */
    run: protectedProcedure
        .input(z.object({ command: z.string(), timeoutMs: z.number().int().positive().max(600_000).optional() }))
        .mutation(({ ctx, input }) =>
            ctx.processes.run(input.command, ctx.config.workspaceDir, input.timeoutMs),
        ),

    /** Start a long-running background command (e.g. `bun install`). */
    startBackground: protectedProcedure
        .input(z.object({ command: z.string(), name: z.string().optional() }))
        .mutation(({ ctx, input }) =>
            ctx.processes.start({
                command: input.command,
                name: input.name,
                kind: 'command',
                cwd: ctx.config.workspaceDir,
            }),
        ),

    /** Open an interactive shell. */
    createTerminal: protectedProcedure.mutation(({ ctx }) =>
        ctx.processes.start({
            command: process.platform === 'win32' ? 'cmd.exe' : 'bash -l',
            name: 'Terminal',
            kind: 'terminal',
            cwd: ctx.config.workspaceDir,
        }),
    ),

    list: protectedProcedure.query(({ ctx }) => ctx.processes.list()),

    write: protectedProcedure
        .input(z.object({ id: z.string(), data: z.string() }))
        .mutation(({ ctx, input }) => {
            ctx.processes.write(input.id, input.data);
            return {};
        }),

    kill: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
        await ctx.processes.remove(input.id);
        return {};
    }),

    restart: protectedProcedure
        .input(z.object({ id: z.string() }))
        .mutation(({ ctx, input }) => ctx.processes.restart(input.id, ctx.config.workspaceDir)),

    output: protectedProcedure
        .input(z.object({ id: z.string() }))
        .subscription(async function* ({ ctx, input, signal }) {
            yield* ctx.processes.output(input.id, signal);
        }),
});

/** Named tasks from the sandbox config, e.g. the `dev` server the canvas previews. */
export const taskRouter = router({
    list: protectedProcedure.query(({ ctx }) =>
        ctx.config.tasks.map((task) => ({
            ...task,
            running: ctx.processes.get(task.id)?.running ?? false,
        })),
    ),

    get: protectedProcedure.input(z.object({ id: z.string() })).query(({ ctx, input }) => {
        const task = ctx.config.tasks.find((t) => t.id === input.id);
        if (!task) {
            return null;
        }
        return { ...task, running: ctx.processes.get(task.id)?.running ?? false };
    }),

    run: protectedProcedure.input(z.object({ id: z.string() })).mutation(({ ctx, input }) => {
        const task = ctx.config.tasks.find((t) => t.id === input.id);
        if (!task) {
            throw new Error(`Task ${input.id} not found`);
        }
        return ctx.processes.start({
            id: task.id,
            name: task.name,
            command: task.command,
            kind: 'task',
            cwd: ctx.config.workspaceDir,
        });
    }),

    restart: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
        const task = ctx.config.tasks.find((t) => t.id === input.id);
        if (!task) {
            throw new Error(`Task ${input.id} not found`);
        }
        if (!ctx.processes.get(task.id)) {
            return ctx.processes.start({
                id: task.id,
                name: task.name,
                command: task.command,
                kind: 'task',
                cwd: ctx.config.workspaceDir,
            });
        }
        return ctx.processes.restart(task.id, ctx.config.workspaceDir);
    }),

    stop: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
        await ctx.processes.kill(input.id);
        return {};
    }),
});
