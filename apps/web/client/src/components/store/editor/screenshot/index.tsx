import { api } from '@/trpc/client';
import { isAfter, subMinutes } from 'date-fns';
import { debounce } from 'lodash';
import { makeAutoObservable } from 'mobx';
import type { EditorEngine } from '../engine';

/** Minimum gap between thumbnail refreshes. */
const MIN_MINUTES_BETWEEN = 3;

export class ScreenshotManager {
    _lastScreenshotTime: Date | null = null;
    isCapturing = false;

    constructor(private editorEngine: EditorEngine) {
        makeAutoObservable(this);
    }

    get lastScreenshotAt() {
        return this._lastScreenshotTime;
    }

    set lastScreenshotAt(time: Date | null) {
        this._lastScreenshotTime = time;
    }

    // 10 second debounce
    captureScreenshot = debounce(
        this.debouncedCaptureScreenshot,
        10000,
    );

    /**
     * Screenshot the running app from inside a preview frame (via the preload script) and save it
     * as the project's dashboard thumbnail. At most once every few minutes.
     */
    private async debouncedCaptureScreenshot() {
        if (this.isCapturing) {
            return;
        }
        if (this.lastScreenshotAt && isAfter(this.lastScreenshotAt, subMinutes(new Date(), MIN_MINUTES_BETWEEN))) {
            return;
        }
        this.isCapturing = true;
        try {
            const frames = this.editorEngine.frames.getAll().filter((frame) => !!frame.view?.captureScreenshot);
            for (const frame of frames) {
                const result = await frame.view?.captureScreenshot();
                const dataUrl = result?.data;
                if (!dataUrl) continue;
                const base64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
                const mimeType = result.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
                await api.project.savePreview.mutate({
                    projectId: this.editorEngine.projectId,
                    mimeType,
                    data: base64,
                });
                this.lastScreenshotAt = new Date();
                return;
            }
        } catch (error) {
            console.error('Error capturing screenshot', error);
        } finally {
            this.isCapturing = false;
        }
    }

    clear() {
        this.lastScreenshotAt = null;
    }
}
