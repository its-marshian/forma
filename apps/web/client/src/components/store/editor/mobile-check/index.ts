import type { PenpalChildMethods } from '@onlook/penpal';
import { makeAutoObservable, runInAction } from 'mobx';
import type { EditorEngine } from '../engine';

export type MobileIssue = ReturnType<PenpalChildMethods['checkMobileLayout']>[number];

/** Screens narrower than this are phones (Tailwind's `md` breakpoint). */
export const PHONE_MAX_WIDTH = 768;
/** Wait for the page to settle after a change before checking it again. */
const CHECK_DELAY_MS = 1500;

/**
 * Checks every phone screen for what usually breaks on phones (plan 2B item 7): content wider
 * than the screen, text running into other text, buttons and links too small to tap. Runs again
 * each time a phone screen's page changes.
 */
export class MobileCheckManager {
    /** Issues per phone screen; a screen with no entry has not been checked yet. */
    issues = new Map<string, MobileIssue[]>();
    private timers = new Map<string, ReturnType<typeof setTimeout>>();

    constructor(private editorEngine: EditorEngine) {
        makeAutoObservable<MobileCheckManager, 'timers'>(this, { timers: false });
    }

    isPhone(frameId: string): boolean {
        const frame = this.editorEngine.frames.get(frameId)?.frame;
        return !!frame && frame.dimension.width < PHONE_MAX_WIDTH;
    }

    /** Called when a screen's page has been (re)processed. */
    schedule(frameId: string) {
        if (!this.isPhone(frameId)) {
            if (this.issues.has(frameId)) this.issues.delete(frameId);
            return;
        }
        clearTimeout(this.timers.get(frameId));
        this.timers.set(
            frameId,
            setTimeout(() => {
                this.timers.delete(frameId);
                void this.run(frameId);
            }, CHECK_DELAY_MS),
        );
    }

    async run(frameId: string) {
        const view = this.editorEngine.frames.get(frameId)?.view;
        if (!view || !this.isPhone(frameId)) return;
        try {
            const issues = await view.checkMobileLayout();
            // A preload script from before this check existed returns nothing: show no result.
            if (!Array.isArray(issues)) return;
            runInAction(() => this.issues.set(frameId, issues));
        } catch (error) {
            console.warn('[MobileCheck] Could not check the phone screen', error);
        }
    }

    clear() {
        for (const timer of this.timers.values()) clearTimeout(timer);
        this.timers.clear();
        this.issues.clear();
    }
}
