import { env } from '@/env';
import { createTRPCRouter, protectedProcedure } from '@/server/api/trpc';
import { trackEvent } from '@/utils/analytics/server';
import { TRPCError } from '@trpc/server';
import FirecrawlApp from '@mendable/firecrawl-js';
import { initModel } from '@onlook/ai';
import { deleteProjectsWithResources } from '@/server/project-cleanup';
import { getPreviewUrl, nameExpoApp } from '@/server/sandbox-host';
import { STORAGE_BUCKETS } from '@onlook/constants';
import {
    branches,
    canvases,
    conversations,
    createDefaultBranch,
    createDefaultCanvas,
    createDefaultConversation,
    createDefaultFrames,
    createDefaultUserCanvas,
    frames,
    fromDbCanvas,
    fromDbFrame,
    fromDbProject,
    projectCreateRequestInsertSchema,
    projectCreateRequests,
    projectInsertSchema,
    projects,
    projectUpdateSchema,
    toDbPreviewImg,
    userCanvases,
    userProjects,
    type Canvas,
    type UserCanvas
} from '@onlook/db';
import { compressImageServer } from '@onlook/image-server';
import { LLMProvider, PLATFORM_MODELS, ProjectCreateRequestStatus, ProjectRole } from '@onlook/models';
import { getScreenshotPath } from '@onlook/utility';
import { generateText } from 'ai';
import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { projectCreateRequestRouter } from './createRequest';
import { fork } from './fork';
import { extractCsbPort, verifyProjectAccess, verifySandboxAccess } from './helper';

export const projectRouter = createTRPCRouter({
    hasAccess: protectedProcedure
        .input(z.object({ projectId: z.string() }))
        .query(async ({ ctx, input }) => {
            const user = ctx.user;
            const project = await ctx.db.query.projects.findFirst({
                where: eq(projects.id, input.projectId),
                with: {
                    userProjects: {
                        where: eq(userProjects.userId, user.id),
                    },
                },
            });
            return !!project && project.userProjects.length > 0;
        }),
    createRequest: projectCreateRequestRouter,
    /**
     * Save a screenshot the editor took of the running app (from inside the preview frame)
     * as the project's dashboard thumbnail.
     */
    savePreview: protectedProcedure
        .input(
            z.object({
                projectId: z.string(),
                mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
                // base64 without the data: prefix; ~4 MB decoded at most
                data: z.string().min(100).max(6_000_000),
            }),
        )
        .mutation(async ({ ctx, input }) => {
            await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
            const buffer = Buffer.from(input.data, 'base64');
            const compressed = await compressImageServer(buffer, undefined, {
                quality: 80,
                width: 1024,
                height: 1024,
                format: 'jpeg',
            });
            const finalBuffer = compressed.buffer ?? buffer;
            const finalMimeType = compressed.buffer ? 'image/jpeg' : input.mimeType;
            const path = getScreenshotPath(input.projectId, finalMimeType);

            const { data, error } = await ctx.supabase.storage
                .from(STORAGE_BUCKETS.PREVIEW_IMAGES)
                .upload(path, finalBuffer, { contentType: finalMimeType });
            if (error || !data) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: `Preview upload failed: ${error?.message ?? 'no data returned'}`,
                });
            }

            const preview = toDbPreviewImg({
                type: 'storage',
                storagePath: { bucket: STORAGE_BUCKETS.PREVIEW_IMAGES, path: data.path },
                updatedAt: new Date(),
            });
            // Thumbnail only: leave `updatedAt` alone so "last edited" stays accurate.
            await ctx.db
                .update(projects)
                .set({
                    previewImgUrl: preview.previewImgUrl,
                    previewImgPath: preview.previewImgPath,
                    previewImgBucket: preview.previewImgBucket,
                    updatedPreviewImgAt: preview.updatedPreviewImgAt,
                })
                .where(eq(projects.id, input.projectId));
            return { path: data.path };
        }),
    captureScreenshot: protectedProcedure
        .input(z.object({ projectId: z.string() }))
        .mutation(async ({ ctx, input }) => {
            try {
                await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
                if (!env.FIRECRAWL_API_KEY) {
                    throw new Error('FIRECRAWL_API_KEY is not configured');
                }

                const branch = await ctx.db.query.branches.findFirst({
                    where: and(eq(branches.projectId, input.projectId), eq(branches.isDefault, true)),
                    with: {
                        frames: true,
                    },
                });

                if (!branch) {
                    throw new Error('Branch not found');
                }

                if (!branch.sandboxId) {
                    throw new Error('No sandbox found for branch');
                }

                // Extract port from existing frame URL or fall back to 3000
                const port = extractCsbPort(branch.frames) ?? 3000;
                const url = await getPreviewUrl(branch.sandboxId, port);
                const app = new FirecrawlApp({ apiKey: env.FIRECRAWL_API_KEY });

                // Optional: Add actions to click the button for CSB free tier
                // const _csbFreeActions = [{
                //     type: 'click',
                //     selector: '#btn-answer-yes',
                // }];
                const result = await app.scrapeUrl(url, {
                    formats: ['screenshot'],
                    onlyMainContent: true,
                    timeout: 10000,
                });

                if (!result.success) {
                    throw new Error(`Failed to scrape URL: ${result.error || 'Unknown error'}`);
                }

                const screenshotUrl = result.screenshot;

                if (!screenshotUrl) {
                    throw new Error('Invalid screenshot URL');
                }

                const response = await fetch(screenshotUrl, {
                    signal: AbortSignal.timeout(10000),
                });
                if (!response.ok) {
                    throw new Error(`Failed to fetch screenshot: ${response.status} ${response.statusText}`);
                }

                const arrayBuffer = await response.arrayBuffer();
                const mimeType = response.headers.get('content-type') ?? 'image/png';
                const buffer = Buffer.from(arrayBuffer);

                const compressedImage = await compressImageServer(buffer, undefined, {
                    quality: 80,
                    width: 1024,
                    height: 1024,
                    format: 'jpeg',
                });

                const useCompressed = !!compressedImage.buffer;
                const finalMimeType = useCompressed ? 'image/jpeg' : mimeType;
                const finalBuffer = useCompressed ? (compressedImage.buffer ?? buffer) : buffer;

                const path = getScreenshotPath(input.projectId, finalMimeType);

                const { data, error } = await ctx.supabase.storage
                    .from(STORAGE_BUCKETS.PREVIEW_IMAGES)
                    .upload(path, finalBuffer, {
                        contentType: finalMimeType,
                    });

                if (error) {
                    throw new Error(`Supabase upload error: ${error.message}`);
                }

                if (!data) {
                    throw new Error('No data returned from storage upload');
                }

                const {
                    previewImgUrl,
                    previewImgPath,
                    previewImgBucket,
                    updatedPreviewImgAt,
                } = toDbPreviewImg({
                    type: 'storage',
                    storagePath: {
                        bucket: STORAGE_BUCKETS.PREVIEW_IMAGES,
                        path: data.path,
                    },
                    updatedAt: new Date(),
                });

                await ctx.db.update(projects)
                    .set({
                        previewImgUrl,
                        previewImgPath,
                        previewImgBucket,
                        updatedPreviewImgAt,
                        updatedAt: new Date(),
                    })
                    .where(eq(projects.id, input.projectId));

                return { success: true, path: data.path };
            } catch (error) {
                console.error('Error capturing project screenshot:', error);
                return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
            }
        }),
    list: protectedProcedure
        .input(z.object({
            limit: z.number().optional(),
            excludeProjectId: z.string().optional(),
        }).optional())
        .query(async ({ ctx, input }) => {
            const fetchedUserProjects = await ctx.db.query.userProjects.findMany({
                where: input?.excludeProjectId ? and(
                    eq(userProjects.userId, ctx.user.id),
                    ne(userProjects.projectId, input.excludeProjectId),
                ) : eq(userProjects.userId, ctx.user.id),
                with: {
                    project: true,
                },
                limit: input?.limit,
            });
            return fetchedUserProjects.map((userProject) => fromDbProject(userProject.project)).sort((a, b) => new Date(b.metadata.updatedAt).getTime() - new Date(a.metadata.updatedAt).getTime());
        }),
    /** The user's projects with their role in each, newest edit first (dashboard: "My projects" vs "Shared with me"). */
    listWithRole: protectedProcedure.query(async ({ ctx }) => {
        const rows = await ctx.db.query.userProjects.findMany({
            where: eq(userProjects.userId, ctx.user.id),
            with: { project: true },
        });
        return rows
            .map((row) => ({ project: fromDbProject(row.project), role: row.role }))
            .sort(
                (a, b) =>
                    new Date(b.project.metadata.updatedAt).getTime() -
                    new Date(a.project.metadata.updatedAt).getTime(),
            );
    }),
    get: protectedProcedure
        .input(z.object({ projectId: z.string() }))
        .query(async ({ ctx, input }) => {
            await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
            const project = await ctx.db.query.projects.findFirst({
                where: eq(projects.id, input.projectId),
            });
            if (!project) {
                console.error('project not found');
                return null;
            }
            return fromDbProject(project)
        }),
    getProjectWithCanvas: protectedProcedure
        .input(z.object({ projectId: z.string() }))
        .query(async ({ ctx, input }) => {
            await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
            const project = await ctx.db.query.projects.findFirst({
                where: eq(projects.id, input.projectId),
                with: {
                    canvas: {
                        with: {
                            frames: true,
                            userCanvases: {
                                where: eq(userCanvases.userId, ctx.user.id),
                            },
                        },
                    },
                },
            });
            if (!project) {
                console.error('project not found');
                return null;
            }
            const canvas: Canvas = project.canvas ?? createDefaultCanvas(project.id);
            const userCanvas: UserCanvas = project.canvas?.userCanvases[0] ?? createDefaultUserCanvas(ctx.user.id, canvas.id);

            return {
                project: fromDbProject(project),
                userCanvas: fromDbCanvas(userCanvas),
                frames: project.canvas?.frames.map(fromDbFrame) ?? [],
            };
        }),
    create: protectedProcedure
        .input(z.object({
            project: projectInsertSchema,
            userId: z.string(),
            sandboxId: z.string(),
            sandboxUrl: z.string(),
            /** A mobile app (Expo): start with a phone screen only. */
            mobileApp: z.boolean().optional(),
            creationData: projectCreateRequestInsertSchema
                .omit({
                    projectId: true,
                })
                .optional(),
        }))
        .mutation(async ({ ctx, input }) => {
            // The owner is always the signed-in user (the input field is kept for the client's
            // shape), and a sandbox already tied to someone else's project can't be claimed:
            // that would give this user access to their code.
            if (input.userId !== ctx.user.id) {
                throw new TRPCError({ code: 'FORBIDDEN', message: 'Projects can only be created for yourself' });
            }
            await verifySandboxAccess(ctx.db, ctx.user.id, input.sandboxId);
            if (input.project.sandboxId) {
                await verifySandboxAccess(ctx.db, ctx.user.id, input.project.sandboxId);
            }
            if (input.mobileApp) {
                // Before the editor opens, so the app is never shown under the template's name.
                // A failure only leaves the template's name, which the user can change later.
                await nameExpoApp(input.sandboxId, input.project.name).catch((error: unknown) => {
                    console.error('Could not name the mobile app', error);
                });
            }
            return await ctx.db.transaction(async (tx) => {
                // 1. Insert the new project
                const [newProject] = await tx.insert(projects).values(input.project).returning();
                if (!newProject) {
                    throw new Error('Failed to create project in database');
                }

                // 2. Create the default branch
                const newBranch = createDefaultBranch({
                    projectId: newProject.id,
                    sandboxId: input.sandboxId,
                });
                await tx.insert(branches).values(newBranch);

                // 3. Create the association in the junction table
                await tx.insert(userProjects).values({
                    userId: input.userId,
                    projectId: newProject.id,
                    role: ProjectRole.OWNER,
                });

                // 4. Create the default canvas
                const newCanvas = createDefaultCanvas(newProject.id);
                await tx.insert(canvases).values(newCanvas);

                const newUserCanvas = createDefaultUserCanvas(input.userId, newCanvas.id, {
                    x: '120',
                    y: '120',
                    scale: '0.56',
                });
                await tx.insert(userCanvases).values(newUserCanvas);

                // 5. Create the default screens: desktop with a phone beside it (mobile apps: the phone)
                await tx.insert(frames).values(
                    createDefaultFrames({
                        canvasId: newCanvas.id,
                        branchId: newBranch.id,
                        url: input.sandboxUrl,
                        mobileApp: input.mobileApp,
                    }),
                );

                // 6. Create the default chat conversation
                await tx.insert(conversations).values(createDefaultConversation(newProject.id));

                // 7. Create the creation request
                if (input.creationData) {
                    await tx.insert(projectCreateRequests).values({
                        ...input.creationData,
                        status: ProjectCreateRequestStatus.PENDING,
                        projectId: newProject.id,
                    });
                }

                trackEvent({
                    distinctId: input.userId,
                    event: 'user_create_project',
                    properties: {
                        projectId: newProject.id,
                    },
                });
                return newProject;
            });
        }),
    fork,
    generateName: protectedProcedure
        .input(z.object({
            prompt: z.string(),
        }))
        .mutation(async ({ ctx, input }): Promise<string> => {
            try {
                const { model, providerOptions, headers } = initModel({
                    provider: LLMProvider.OPENROUTER,
                    model: PLATFORM_MODELS.quick,
                    reasoning: false,
                });

                const MAX_NAME_LENGTH = 50;
                const result = await generateText({
                    model,
                    headers,
                    prompt: `Generate a concise and meaningful project name (2-4 words maximum) that reflects the main purpose or theme of the project based on user's creation prompt. Generate only the project name, nothing else. Keep it short and descriptive. User's creation prompt: <prompt>${input.prompt}</prompt>`,
                    providerOptions,
                    maxOutputTokens: 50,
                    experimental_telemetry: {
                        isEnabled: true, metadata: {
                            userId: ctx.user.id,
                            tags: ['project-name-generation'],
                        }
                    },
                });

                const generatedName = result.text.trim();
                if (generatedName && generatedName.length > 0 && generatedName.length <= MAX_NAME_LENGTH) {
                    return generatedName;
                }

                return 'New Project';
            } catch (error) {
                console.error('Error generating project name:', error);
                return 'New Project';
            }
        }),
    delete: protectedProcedure
        .input(z.object({ id: z.string() }))
        .mutation(async ({ ctx, input }) => {
            await verifyProjectAccess(ctx.db, ctx.user.id, input.id);
            // Unpublishes the site and deletes its sandboxes before the rows go.
            await deleteProjectsWithResources(ctx.db, [input.id]);
        }),
    getPreviewProjects: protectedProcedure
        .input(z.object({ userId: z.string() }))
        .query(async ({ ctx, input }) => {
            // A user may only list their own preview projects — the userId is
            // part of the input schema for backwards-compat client shape, but
            // is not trusted; the session's own id is the authorization source.
            if (input.userId !== ctx.user.id) {
                throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Unauthorized' });
            }
            const projects = await ctx.db.query.userProjects.findMany({
                where: eq(userProjects.userId, input.userId),
                with: {
                    project: true,
                },
            });
            return projects.map((project) => fromDbProject(project.project));
        }),
    // The sandbox a project points at is set when it is created, never through an update.
    update: protectedProcedure.input(projectUpdateSchema.omit({ sandboxId: true, sandboxUrl: true })).mutation(async ({ ctx, input }) => {
        await verifyProjectAccess(ctx.db, ctx.user.id, input.id);
        const [updatedProject] = await ctx.db.update(projects).set({
            ...input,
            updatedAt: new Date(),
        }).where(
            eq(projects.id, input.id)
        ).returning();
        if (!updatedProject) {
            throw new Error('Project not found');
        }
        return fromDbProject(updatedProject);
    }),
    addTag: protectedProcedure.input(z.object({
        projectId: z.string(),
        tag: z.string(),
    })).mutation(async ({ ctx, input }) => {
        await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
        const project = await ctx.db.query.projects.findFirst({
            where: eq(projects.id, input.projectId),
        });

        if (!project) {
            throw new Error('Project not found');
        }

        const currentTags = project.tags ?? [];
        const newTags = currentTags.includes(input.tag)
            ? currentTags
            : [...currentTags, input.tag];

        await ctx.db.update(projects).set({
            tags: newTags,
            updatedAt: new Date(),
        }).where(eq(projects.id, input.projectId));

        return { success: true, tags: newTags };
    }),
    removeTag: protectedProcedure.input(z.object({
        projectId: z.string(),
        tag: z.string(),
    })).mutation(async ({ ctx, input }) => {
        await verifyProjectAccess(ctx.db, ctx.user.id, input.projectId);
        const project = await ctx.db.query.projects.findFirst({
            where: eq(projects.id, input.projectId),
        });

        if (!project) {
            throw new Error('Project not found');
        }

        const currentTags = project.tags ?? [];
        const newTags = currentTags.filter(tag => tag !== input.tag);

        await ctx.db.update(projects).set({
            tags: newTags,
            updatedAt: new Date(),
        }).where(eq(projects.id, input.projectId));

        return { success: true, tags: newTags };
    }),
});
