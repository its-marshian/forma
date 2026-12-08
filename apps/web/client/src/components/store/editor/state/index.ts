import {
    type BranchTabValue,
    type BrandTabValue,
    ChatType,
    EditorMode,
    InsertMode,
    LeftPanelTabValue
} from '@onlook/models';
import { debounce } from 'lodash';
import { makeAutoObservable } from 'mobx';

/**
 * The two ways to work on a project (plan D3). Both edit the same code.
 * Autonomous: chat-first, for people who describe what they want. Design: full visual control.
 */
export enum Workspace {
    AUTONOMOUS = 'autonomous',
    DESIGN = 'design',
}

export enum RightPanelTab {
    DESIGN = 'design',
    CHAT = 'chat',
}

const WORKSPACE_KEY = 'lathe_workspace';

function readSavedWorkspace(): Workspace {
    if (typeof window === 'undefined') return Workspace.DESIGN;
    const saved = window.localStorage.getItem(WORKSPACE_KEY);
    return saved === Workspace.AUTONOMOUS ? Workspace.AUTONOMOUS : Workspace.DESIGN;
}

export class StateManager {
    private _canvasScrolling = false;
    hotkeysOpen = false;
    publishOpen = false;
    leftPanelLocked = false;
    canvasPanning = false;
    isDragSelecting = false;

    editorMode: EditorMode = EditorMode.DESIGN;
    private _workspace: Workspace = readSavedWorkspace();
    insertMode: InsertMode | null = null;
    leftPanelTab: LeftPanelTabValue | null = LeftPanelTabValue.LAYERS;
    /** Design workspace right panel: element properties, or the AI chat. */
    rightPanelTab: RightPanelTab = RightPanelTab.DESIGN;
    brandTab: BrandTabValue | null = null;
    branchTab: BranchTabValue | null = null;
    manageBranchId: string | null = null;

    chatMode: ChatType = ChatType.EDIT;

    constructor() {
        makeAutoObservable(this);
    }

    get workspace(): Workspace {
        return this._workspace;
    }

    /** Switch workspace; remembered for the next project you open. */
    set workspace(value: Workspace) {
        this._workspace = value;
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(WORKSPACE_KEY, value);
        }
        // Code view and the design tools belong to Design; Autonomous always starts on the live app.
        if (value === Workspace.AUTONOMOUS && this.editorMode !== EditorMode.PREVIEW) {
            this.editorMode = EditorMode.DESIGN;
        }
    }

    set canvasScrolling(value: boolean) {
        this._canvasScrolling = value;
        this.resetCanvasScrolling();
    }

    get shouldHideOverlay() {
        return this._canvasScrolling || this.canvasPanning
    }

    private resetCanvasScrolling() {
        this.resetCanvasScrollingDebounced();
    }

    private resetCanvasScrollingDebounced = debounce(() => {
        this.canvasScrolling = false;
    }, 150);

    clear() {
        this.hotkeysOpen = false;
        this.publishOpen = false;
        this.branchTab = null;
        this.manageBranchId = null;
        this.resetCanvasScrollingDebounced.cancel();
    }
}
