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
import { isPublishingEnabled } from '@/utils/features';

/**
 * One workspace, two levels (plan D14). Both edit the same code.
 * Simple (default): canvas, chat, library and plain-language controls.
 * Advanced: adds layers, CSS properties, branches, code and free placement.
 * The stored values keep their earlier names ('autonomous' / 'design') so saved choices survive.
 */
export enum Workspace {
    SIMPLE = 'autonomous',
    ADVANCED = 'design',
}

export enum RightPanelTab {
    DESIGN = 'design',
    CHAT = 'chat',
}

const WORKSPACE_KEY = 'lathe_workspace';

/** New users start in Simple; Advanced is remembered once chosen. */
function readSavedWorkspace(): Workspace {
    if (typeof window === 'undefined') return Workspace.SIMPLE;
    const saved = window.localStorage.getItem(WORKSPACE_KEY);
    return saved === Workspace.ADVANCED ? Workspace.ADVANCED : Workspace.SIMPLE;
}

export class StateManager {
    private _canvasScrolling = false;
    hotkeysOpen = false;
    publishOpen = false;

    /** Whether Lathe hosts sites (V1 is design only); the AI's help follows it. */
    get publishingEnabled(): boolean {
        return isPublishingEnabled();
    }
    /** Simple mode's step-by-step custom domain dialog. */
    domainWizardOpen = false;
    /** Simple mode's "Search & sharing" dialog (title, description, share image, icon). */
    siteDetailsOpen = false;
    leftPanelLocked = false;
    canvasPanning = false;
    isDragSelecting = false;

    editorMode: EditorMode = EditorMode.DESIGN;
    private _workspace: Workspace = readSavedWorkspace();
    insertMode: InsertMode | null = null;
    leftPanelTab: LeftPanelTabValue | null = LeftPanelTabValue.LAYERS;
    /** Right panel: element controls (CSS properties in Advanced, plain controls in Simple), or the AI chat. Simple opens on the chat. */
    rightPanelTab: RightPanelTab = this._workspace === Workspace.SIMPLE ? RightPanelTab.CHAT : RightPanelTab.DESIGN;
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

    get isAdvanced(): boolean {
        return this._workspace === Workspace.ADVANCED;
    }

    /** Switch between Simple and Advanced; remembered for the next project you open. */
    set workspace(value: Workspace) {
        this._workspace = value;
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(WORKSPACE_KEY, value);
        }
        // Code view belongs to Advanced; Simple always starts on the canvas.
        if (value === Workspace.SIMPLE && this.editorMode !== EditorMode.PREVIEW) {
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
        this.domainWizardOpen = false;
        this.siteDetailsOpen = false;
        this.branchTab = null;
        this.manageBranchId = null;
        this.resetCanvasScrollingDebounced.cancel();
    }
}
