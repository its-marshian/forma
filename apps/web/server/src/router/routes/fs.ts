import { cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { resolveInWorkspace } from '../../agent/paths';
import { watchDirectory } from '../../agent/watch';
import { protectedProcedure, router } from '../trpc';

/** Extensions read as binary (base64 over the wire); everything else is read as UTF-8 text. */
const BINARY_EXTENSIONS = new Set([
    '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.ico', '.bmp', '.tiff',
    '.woff', '.woff2', '.ttf', '.otf', '.eot',
    '.mp3', '.mp4', '.webm', '.wav', '.ogg', '.mov',
    '.pdf', '.zip', '.gz', '.tar', '.wasm',
]);

const pathInput = z.object({ path: z.string() });

export const fsRouter = router({
    readFile: protectedProcedure.input(pathInput).query(async ({ ctx, input }) => {
        const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
        if (BINARY_EXTENSIONS.has(path.extname(absolute).toLowerCase())) {
            const data = await readFile(absolute);
            return { type: 'binary' as const, path: input.path, base64: data.toString('base64') };
        }
        return { type: 'text' as const, path: input.path, content: await readFile(absolute, 'utf8') };
    }),

    writeFile: protectedProcedure
        .input(
            z.object({
                path: z.string(),
                content: z.string(),
                encoding: z.enum(['utf8', 'base64']).default('utf8'),
                overwrite: z.boolean().default(true),
            }),
        )
        .mutation(async ({ ctx, input }) => {
            const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
            await mkdir(path.dirname(absolute), { recursive: true });
            const data = input.encoding === 'base64' ? Buffer.from(input.content, 'base64') : input.content;
            await writeFile(absolute, data, { flag: input.overwrite ? 'w' : 'wx' });
            return { success: true };
        }),

    stat: protectedProcedure.input(pathInput).query(async ({ ctx, input }) => {
        const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
        const s = await stat(absolute);
        return {
            type: s.isDirectory() ? ('directory' as const) : ('file' as const),
            isSymlink: s.isSymbolicLink(),
            size: s.size,
            mtime: s.mtimeMs,
            ctime: s.ctimeMs,
            atime: s.atimeMs,
        };
    }),

    listFiles: protectedProcedure.input(pathInput).query(async ({ ctx, input }) => {
        const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
        const entries = await readdir(absolute, { withFileTypes: true });
        return {
            files: entries.map((entry) => ({
                name: entry.name,
                type: entry.isDirectory() ? ('directory' as const) : ('file' as const),
                isSymlink: entry.isSymbolicLink(),
            })),
        };
    }),

    rename: protectedProcedure
        .input(z.object({ oldPath: z.string(), newPath: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const from = resolveInWorkspace(ctx.config.workspaceDir, input.oldPath);
            const to = resolveInWorkspace(ctx.config.workspaceDir, input.newPath);
            await mkdir(path.dirname(to), { recursive: true });
            await rename(from, to);
            return {};
        }),

    copy: protectedProcedure
        .input(
            z.object({
                sourcePath: z.string(),
                targetPath: z.string(),
                recursive: z.boolean().default(false),
                overwrite: z.boolean().default(false),
            }),
        )
        .mutation(async ({ ctx, input }) => {
            const from = resolveInWorkspace(ctx.config.workspaceDir, input.sourcePath);
            const to = resolveInWorkspace(ctx.config.workspaceDir, input.targetPath);
            await cp(from, to, {
                recursive: input.recursive,
                force: input.overwrite,
                errorOnExist: !input.overwrite,
            });
            return {};
        }),

    remove: protectedProcedure
        .input(z.object({ path: z.string(), recursive: z.boolean().default(false) }))
        .mutation(async ({ ctx, input }) => {
            const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
            if (absolute === ctx.config.workspaceDir) {
                throw new Error('Refusing to delete the workspace root');
            }
            await rm(absolute, { recursive: input.recursive, force: false });
            return {};
        }),

    mkdir: protectedProcedure.input(pathInput).mutation(async ({ ctx, input }) => {
        const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
        await mkdir(absolute, { recursive: true });
        return {};
    }),

    /** One-time link (valid 60s) to download `path` as a zip from `GET /download/<ticket>`. */
    createDownload: protectedProcedure.input(pathInput).mutation(async ({ ctx, input }) => {
        const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
        if (!(await stat(absolute)).isDirectory()) {
            throw new Error(`Not a directory: ${input.path}`);
        }
        return { path: `/download/${ctx.downloads.issue(absolute)}` };
    }),

    watch: protectedProcedure
        .input(
            z.object({
                path: z.string(),
                recursive: z.boolean().default(true),
                excludes: z.array(z.string()).default([]),
            }),
        )
        .subscription(async function* ({ ctx, input, signal }) {
            const absolute = resolveInWorkspace(ctx.config.workspaceDir, input.path);
            yield* watchDirectory(
                ctx.config.workspaceDir,
                absolute,
                { recursive: input.recursive, excludes: input.excludes },
                signal,
            );
        }),
});
