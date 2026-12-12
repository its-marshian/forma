import { fsRouter } from './routes/fs';
import { processRouter, taskRouter } from './routes/process';
import { systemRouter } from './routes/system';
import { router } from './trpc';

export const appRouter = router({
    fs: fsRouter,
    process: processRouter,
    task: taskRouter,
    system: systemRouter,
});

export type AppRouter = typeof appRouter;
