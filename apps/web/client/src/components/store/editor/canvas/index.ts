import { api } from '@/trpc/client';
import { DefaultSettings } from '@onlook/constants';
import { DefaultDesktopFrame } from '@onlook/db';
import type { Canvas, RectPosition } from '@onlook/models';
import { debounce } from 'lodash';
import { makeAutoObservable } from 'mobx';
import type { EditorEngine } from '../engine';
import { Workspace } from '../state';

export class CanvasManager {
    private _id: string = '';
    private _scale: number = DefaultSettings.SCALE;
    private _position: RectPosition = DefaultSettings.PAN_POSITION;

    constructor(private readonly editorEngine: EditorEngine) {
        this._position = this.getDefaultPanPosition();
        makeAutoObservable(this);
    }

    applyCanvas(canvas: Canvas) {
        this.id = canvas.id;
        this.scale = canvas.scale ?? DefaultSettings.SCALE;
        this.position = canvas.position ?? this.getDefaultPanPosition();
    }

    getDefaultPanPosition(): RectPosition {
        let x = 200;
        let y = 100;
        const center = false;
        if (center) {
            x = window.innerWidth / 2 - (Number(DefaultDesktopFrame.width) * this._scale) / 2;
            y = window.innerHeight / 2 - (Number(DefaultDesktopFrame.height) * this._scale) / 2;
        }

        return { x, y };
    }

    /** Fit the frames between the current workspace's panels. */
    fitToView() {
        if (this.editorEngine.state.workspace === Workspace.SIMPLE) {
            // Simple: top bar (40), library/pages panel (280), chat + plain controls (400), floating toolbar.
            this.fitToFrames({ top: 80, right: 400, bottom: 80, left: 280 });
            return;
        }
        // Advanced: icon rail (56) + docked left panel (256, when open), right panel (320),
        // frame names above frames, floating toolbar at the bottom.
        const left = 56 + (this.editorEngine.state.leftPanelTab ? 256 : 0);
        this.fitToFrames({ top: 40, right: 320, bottom: 80, left });
    }

    /**
     * Zoom and pan so every frame fits in the part of the canvas the panels leave visible.
     * `insets` is the screen space (px) covered by panels on each side.
     */
    fitToFrames(insets: { top: number; right: number; bottom: number; left: number }, maxScale = 1) {
        const frames = this.editorEngine.frames.getAll().map((data) => data.frame);
        if (frames.length === 0 || typeof window === 'undefined') return;
        const minX = Math.min(...frames.map((f) => f.position.x));
        const minY = Math.min(...frames.map((f) => f.position.y));
        const maxX = Math.max(...frames.map((f) => f.position.x + f.dimension.width));
        const maxY = Math.max(...frames.map((f) => f.position.y + f.dimension.height));
        const width = maxX - minX;
        const height = maxY - minY;
        const PAD = 32;
        const FRAME_BAR = 40; // the frame's own top bar sits above it
        const availWidth = window.innerWidth - insets.left - insets.right - PAD * 2;
        const availHeight = window.innerHeight - insets.top - insets.bottom - PAD * 2 - FRAME_BAR;
        if (width <= 0 || height <= 0 || availWidth <= 0 || availHeight <= 0) return;
        const scale = Math.min(availWidth / width, availHeight / height, maxScale);
        this._scale = scale;
        this.position = {
            x: insets.left + PAD + (availWidth - width * scale) / 2 - minX * scale,
            y: insets.top + PAD + FRAME_BAR - minY * scale,
        };
    }

    get id() {
        return this._id;
    }

    set id(value: string) {
        this._id = value;
    }

    get scale() {
        return this._scale;
    }

    set scale(value: number) {
        this._scale = value;
        this.saveCanvas();
    }

    get position() {
        return this._position;
    }

    set position(value: RectPosition) {
        this._position = value;
        this.saveCanvas();
    }

    // 5 second debounce. Database is used to save working state per user, so we don't need to save too often.
    saveCanvas = debounce(this.undebouncedSaveCanvas, 5000);

    private async undebouncedSaveCanvas() {
        const success = await api.userCanvas.update.mutate({
            projectId: this.editorEngine.projectId,
            canvasId: this.id,
            canvas: {
                scale: this.scale.toString(),
                x: this.position.x.toString(),
                y: this.position.y.toString(),
            },
        });
        if (!success) {
            console.error('Failed to update canvas');
        }
    }

    clear() {
        this._scale = DefaultSettings.SCALE;
        this._position = DefaultSettings.PAN_POSITION;
    }
}
