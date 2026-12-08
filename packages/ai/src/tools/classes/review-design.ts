import { Icons } from '@onlook/ui/icons';
import type { EditorEngine } from '@onlook/web-client/src/components/store/editor/engine';
import { z } from 'zod';
import { rubricAsText } from '../../benchmark/rubric';
import { ClientTool } from '../models/client';

/** Screens narrower than this are phones (same as the editor's mobile check). */
const PHONE_MAX_WIDTH = 768;
const MAX_SCREENS = 3;
/** Screenshots sent to the model are scaled to this width and cut at this height. */
const SHOT_MAX_WIDTH = 1000;
const SHOT_MAX_HEIGHT = 2400;
const SHOT_QUALITY = 0.7;

export interface ReviewIssue {
    kind: string;
    oid: string | null;
    tagName: string;
    text: string;
    detail?: string;
}

export interface ReviewScreen {
    page: string;
    device: 'desktop' | 'phone';
    width: number;
    issues: ReviewIssue[];
    typeSizes: number[];
    screenshot: { mediaType: string; data: string } | null;
    /** Why something could not be checked, if it couldn't. */
    note?: string;
}

export interface ReviewDesignResult {
    screens: ReviewScreen[];
    runtimeErrors: { type: string; content: string }[];
    guidance: string;
}

export const REVIEW_GUIDANCE = `How to use this review:
1. Fix every listed issue that is real: low contrast, images that did not load, filler text, content wider than a phone, overlapping text, tap targets too small, runtime errors. Use each issue's oid to find the element in the code.
2. Then look at each screenshot as a senior designer would and score it against the rubric below. Fix anything that would score below 4, most visible problems first. Keep the user's request and content; improve the design, don't redesign it.
3. Call review_design again only after fixing something, and at most twice per request. Then tell the user in one or two plain sentences what you checked and improved.

Rubric:
${rubricAsText()}`;

export class ReviewDesignTool extends ClientTool {
    static readonly toolName = 'review_design';
    static readonly description =
        'Look at what you built: takes screenshots of the live screens (desktop and phone) and checks them for contrast, broken images, filler text, phone layout problems and runtime errors. Use after building or visibly changing pages, then fix what it finds.';
    static readonly parameters = z.object({
        pages: z
            .array(z.string())
            .optional()
            .describe('Paths to review, e.g. ["/", "/menu"]. Defaults to the screens on the canvas.'),
    });
    static readonly icon = Icons.EyeOpen;

    static readonly toModelOutput = reviewToModelOutput;

    async handle(
        args: z.infer<typeof ReviewDesignTool.parameters>,
        editorEngine: EditorEngine,
    ): Promise<ReviewDesignResult> {
        const branchId = editorEngine.branches.activeBranch.id;
        const frames = pickFrames(
            editorEngine.frames
                .getAll()
                .filter((data) => data.frame.branchId === branchId && data.view)
                .map((data) => ({ id: data.frame.id, width: data.frame.dimension.width, page: pathOf(data.frame.url) })),
            args.pages,
        );

        const screens: ReviewScreen[] = [];
        for (const frame of frames) {
            const view = editorEngine.frames.get(frame.id)?.view;
            const device = frame.width < PHONE_MAX_WIDTH ? 'phone' : 'desktop';
            const screen: ReviewScreen = { page: frame.page, device, width: Math.round(frame.width), issues: [], typeSizes: [], screenshot: null };
            if (!view) continue;
            try {
                const design = await view.checkDesign();
                if (design && Array.isArray(design.issues)) {
                    screen.issues.push(...design.issues);
                    screen.typeSizes = design.typeSizes;
                } else {
                    screen.note = 'Design checks unavailable on this screen (reload the preview).';
                }
                if (device === 'phone') {
                    const mobile = await view.checkMobileLayout();
                    if (Array.isArray(mobile)) {
                        screen.issues.push(
                            ...mobile.map((item) => ({
                                kind: item.kind,
                                oid: item.oid,
                                tagName: item.tagName,
                                text: item.text,
                                detail: item.otherText ? `Runs into "${item.otherText}"` : `${item.width}×${item.height}px`,
                            })),
                        );
                    }
                }
                const shot = await view.captureScreenshot();
                if (shot?.data) screen.screenshot = await shrinkScreenshot(shot.data);
            } catch (error) {
                screen.note = `Could not review this screen: ${error instanceof Error ? error.message : String(error)}`;
            }
            screens.push(screen);
        }

        const runtimeErrors = editorEngine.branches
            .getAllErrors()
            .filter((error) => error.branchId === branchId)
            .slice(0, 5)
            .map((error) => ({ type: String(error.type), content: error.content.slice(0, 500) }));

        return { screens, runtimeErrors, guidance: REVIEW_GUIDANCE };
    }

    static getLabel(input?: z.infer<typeof ReviewDesignTool.parameters>): string {
        return input?.pages?.length ? `Reviewing ${input.pages.join(', ')}` : 'Reviewing the design';
    }
}

/** Up to three screens: requested pages first, then one desktop and one phone screen. */
export function pickFrames<T extends { width: number; page: string }>(frames: T[], pages?: string[]): T[] {
    const wanted = pages?.length ? frames.filter((frame) => pages.includes(frame.page)) : [];
    if (wanted.length) return wanted.slice(0, MAX_SCREENS);
    const desktop = frames.filter((frame) => frame.width >= PHONE_MAX_WIDTH).sort((a, b) => b.width - a.width);
    const phone = frames.filter((frame) => frame.width < PHONE_MAX_WIDTH);
    const picked = [desktop[0], phone[0], desktop.find((frame) => frame.page !== desktop[0]?.page)].filter(
        (frame): frame is T => !!frame,
    );
    return picked.slice(0, MAX_SCREENS);
}

function pathOf(url: string): string {
    try {
        return new URL(url).pathname || '/';
    } catch {
        return '/';
    }
}

/** Scale a screenshot down so it costs fewer tokens; returns base64 without the data: prefix. */
async function shrinkScreenshot(dataUrl: string): Promise<{ mediaType: string; data: string } | null> {
    const source = dataUrl.startsWith('data:') ? dataUrl : `data:image/jpeg;base64,${dataUrl}`;
    try {
        const image = new Image();
        image.src = source;
        await image.decode();
        const scale = Math.min(1, SHOT_MAX_WIDTH / image.naturalWidth);
        const width = Math.round(image.naturalWidth * scale);
        const height = Math.min(Math.round(image.naturalHeight * scale), SHOT_MAX_HEIGHT);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')?.drawImage(image, 0, 0, image.naturalWidth * scale, image.naturalHeight * scale);
        return { mediaType: 'image/jpeg', data: canvas.toDataURL('image/jpeg', SHOT_QUALITY).split(',')[1] ?? '' };
    } catch {
        const [, data] = source.split(',');
        return data ? { mediaType: 'image/jpeg', data } : null;
    }
}

type ModelOutput = { type: 'text'; value: string } | {
    type: 'content';
    value: Array<{ type: 'text'; text: string } | { type: 'media'; data: string; mediaType: string }>;
};

/** Findings as text, then each screenshot as an image the model can look at. */
export function reviewToModelOutput(output: unknown): ModelOutput {
    if (!isReviewResult(output)) {
        return { type: 'text', value: typeof output === 'string' ? output : JSON.stringify(output) };
    }
    const findings = {
        screens: output.screens.map(({ screenshot, ...screen }) => ({
            ...screen,
            screenshot: screenshot ? 'attached below' : 'none',
        })),
        runtimeErrors: output.runtimeErrors,
    };
    const value: Extract<ModelOutput, { type: 'content' }>['value'] = [
        { type: 'text', text: `${JSON.stringify(findings)}\n\n${output.guidance}` },
    ];
    for (const screen of output.screens) {
        if (!screen.screenshot?.data) continue;
        value.push({ type: 'text', text: `Screenshot of ${screen.page} on ${screen.device} (${screen.width}px wide):` });
        value.push({ type: 'media', data: screen.screenshot.data, mediaType: screen.screenshot.mediaType });
    }
    return { type: 'content', value };
}

export function isReviewResult(output: unknown): output is ReviewDesignResult {
    return (
        typeof output === 'object' &&
        output !== null &&
        Array.isArray((output as ReviewDesignResult).screens) &&
        Array.isArray((output as ReviewDesignResult).runtimeErrors)
    );
}
