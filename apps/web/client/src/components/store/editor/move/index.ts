import type { DomElement, ElementPosition } from '@onlook/models';
import type { MoveElementAction, StyleActionTarget } from '@onlook/models/actions';
import { StyleChangeType } from '@onlook/models/style';
import type { PenpalChildMethods } from '@onlook/penpal';
import { getDirectJsxChildOids } from '@onlook/parser';
import { makeAutoObservable } from 'mobx';
import type React from 'react';
import type { EditorEngine } from '../engine';
import type { FrameData } from '../frames';

type FreeMoveStart = ReturnType<PenpalChildMethods['startFreeMove']>;

enum DragState {
    PREPARING = 'preparing',
    IN_PROGRESS = 'in_progress',
}

interface MoveManagerState {
    dragOrigin: ElementPosition;
    dragTarget: DomElement;
    originalIndex: number | null;
    dragState: DragState;
    /** Free placement (Alt-drag, or an element that is already absolutely positioned). */
    free: boolean;
    freeStart: Promise<FreeMoveStart> | null;
    /** The element can't be reordered in code (its parent is in another component, or children are generated). */
    reorderBlocked: boolean;
}

export class MoveManager {
    state: MoveManagerState | null = null;
    MIN_DRAG_DISTANCE = 10;
    MIN_DRAG_PREPARATION_TIME = 150;

    constructor(private editorEngine: EditorEngine) {
        makeAutoObservable(this);
    }

    get shouldDrag() {
        return this.state !== null && this.state.originalIndex !== null;
    }

    get isPreparing() {
        return this.state?.dragState === DragState.PREPARING;
    }

    get isDragInProgress() {
        return this.state?.dragState === DragState.IN_PROGRESS;
    }

    get isFreeDragInProgress() {
        return this.isDragInProgress && this.state?.free === true;
    }

    get isReorderBlocked() {
        return this.isDragInProgress && this.state?.reorderBlocked === true;
    }

    setDragState(dragState: DragState) {
        if (this.state) {
            this.state.dragState = dragState;
        }
    }

    private dragPreparationTimer: ReturnType<typeof setTimeout> | null = null;

    startDragPreparation(el: DomElement, pos: ElementPosition, frameData: FrameData, free = false) {
        if (this.dragPreparationTimer) {
            clearTimeout(this.dragPreparationTimer);
        }

        this.state = {
            dragOrigin: pos,
            dragTarget: el,
            originalIndex: null,
            dragState: DragState.PREPARING,
            free: free || el.styles?.computed?.position === 'absolute',
            freeStart: null,
            reorderBlocked: false,
        };

        this.dragPreparationTimer = setTimeout(() => {
            void (async () => {
                if (this.isPreparing) {
                    await this.prepareDrag(el, frameData);
                }
                this.dragPreparationTimer = null;
            })();
        }, this.MIN_DRAG_PREPARATION_TIME);
    }

    cancelDragPreparation() {
        if (this.dragPreparationTimer) {
            clearTimeout(this.dragPreparationTimer);
            this.dragPreparationTimer = null;
        }
        if (this.state?.dragState === DragState.PREPARING) {
            this.clear();
        }
    }

    async prepareDrag(el: DomElement, frameData: FrameData) {
        if (!this.state || this.state.dragState !== DragState.PREPARING) {
            console.warn('Cannot prepare drag without preparation state');
            return;
        }

        if (!this.editorEngine.elements.selected.some((selected) => selected.domId === el.domId)) {
            console.warn('Element not selected, cannot start drag');
            this.clear();
            return;
        }

        if (this.state.free) {
            // Free placement takes the element out of the layout only once it actually moves.
            this.state.originalIndex = 0;
            return;
        }

        if (!frameData.view) {
            console.error('No frame view found');
            this.clear();
            return;
        }

        const canReorder = await this.canReorderInCode(el, frameData);
        if (!this.state || this.state.dragTarget.domId !== el.domId) {
            return;
        }
        if (!canReorder) {
            this.state.reorderBlocked = true;
            return;
        }

        const originalIndex = await frameData.view.startDrag(el.domId);

        if (originalIndex === null || originalIndex === -1) {
            console.error('Element not found in frame');
            this.clear();
            return;
        }

        this.state.originalIndex = originalIndex;
    }

    /**
     * A reorder is written into the code of the element's parent, so only allow it when the
     * element is written directly inside that parent and the parent's JSX children line up
     * with its DOM children (no `{children}`, `.map(...)` or conditional children).
     */
    private async canReorderInCode(el: DomElement, frameData: FrameData): Promise<boolean> {
        try {
            const view = frameData.view;
            if (!view) return false;
            const parent = await view.getParentElement(el.domId);
            const childOid = el.instanceId ?? el.oid;
            const parentOid = parent ? (parent.instanceId ?? parent.oid) : null;
            if (!parent || !childOid || !parentOid) return false;

            const codeEditor =
                this.editorEngine.branches.getBranchDataById(el.branchId)?.codeEditor ??
                this.editorEngine.fileSystem;
            const parentMetadata = await codeEditor.getJsxElementMetadata(parentOid);
            if (!parentMetadata) return false;

            const childOids = getDirectJsxChildOids(parentMetadata.code);
            if (!childOids?.includes(childOid)) return false;

            const domChildCount = await view.getChildrenCount(parent.domId);
            return childOids.length === domChildCount;
        } catch (error) {
            console.error('Error checking whether element can be reordered:', error);
            return false;
        }
    }

    async drag(
        e: React.MouseEvent<HTMLDivElement>,
        getRelativeMousePositionToWebview: (e: React.MouseEvent<HTMLDivElement>) => ElementPosition,
    ) {
        if (!this.state) {
            return;
        }

        const frameData = this.editorEngine.frames.get(this.state.dragTarget.frameId);
        if (!frameData?.view) {
            console.error('No frameView found for drag');
            return;
        }

        const { x, y } = getRelativeMousePositionToWebview(e);
        const dx = x - this.state.dragOrigin.x;
        const dy = y - this.state.dragOrigin.y;

        if (!this.isDragInProgress) {
            const distance = Math.max(Math.abs(dx), Math.abs(dy));
            if (distance < this.MIN_DRAG_DISTANCE) {
                return;
            }
            this.setDragState(DragState.IN_PROGRESS);
        }

        try {
            this.editorEngine.overlay.clearUI();

            if (this.state.free) {
                const domId = this.state.dragTarget.domId;
                this.state.freeStart ??= frameData.view.startFreeMove(domId);
                const start = await this.state.freeStart;
                if (start && this.state) {
                    await frameData.view.freeMove(domId, dx, dy);
                }
            } else if (this.state.originalIndex !== null) {
                await frameData.view.drag(this.state.dragTarget.domId, dx, dy, x, y);
            }
        } catch (error) {
            console.error('Error during drag:', error);
        }
    }

    async end(_e: React.MouseEvent<HTMLDivElement>) {
        if (!this.state) {
            console.warn('No drag state to end');
            return;
        }

        const savedState = this.state;
        this.clear();

        if (savedState?.dragState !== DragState.IN_PROGRESS) {
            console.warn('Drag was not in progress, ending early');
            await this.endAllDrag();
            return;
        }

        const frameData = this.editorEngine.frames.get(savedState.dragTarget.frameId);
        if (!frameData?.view) {
            console.error('No frameView found for drag end');
            await this.endAllDrag();
            return;
        }

        try {
            const targetDomId = savedState.dragTarget.domId;

            if (savedState.free) {
                await this.endFreeMove(savedState, frameData);
            } else {
                // Handle regular drag with index changes
                const res = await frameData.view.endDrag(targetDomId);
                if (res && savedState.originalIndex !== null) {
                    const { child, parent, newIndex } = res;
                    if (newIndex !== savedState.originalIndex) {
                        const moveAction = this.createMoveAction(
                            frameData.frame.id,
                            child,
                            parent,
                            newIndex,
                            savedState.originalIndex,
                        );
                        await this.editorEngine.action.run(moveAction);
                    }
                }
            }
        } catch (error) {
            console.error('Error ending drag:', error);
        } finally {
            this.clear();
        }
    }

    /** Write the free placement to code: one undoable change for the element (and its parent). */
    private async endFreeMove(savedState: MoveManagerState, frameData: FrameData) {
        const start = savedState.freeStart ? await savedState.freeStart : null;
        const view = frameData.view;
        if (!start || !view) return;
        const domId = savedState.dragTarget.domId;
        const res = await view.endFreeMove(domId);
        if (!res) return;

        const styles: Record<string, string> = start.wasAbsolute
            ? { left: res.left, top: res.top }
            : { position: 'absolute', left: res.left, top: res.top, width: `${Math.round(start.width)}px` };
        const action = this.editorEngine.style.getUpdateStyleAction(styles, [domId]);

        if (start.parentMadeRelative && start.parent) {
            const parent = start.parent;
            const parentTarget: StyleActionTarget = {
                frameId: parent.frameId,
                branchId: parent.branchId,
                domId: parent.domId,
                oid: parent.instanceId ?? parent.oid,
                change: {
                    updated: { position: { value: 'relative', type: StyleChangeType.Value } },
                    original: { position: { value: 'static', type: StyleChangeType.Value } },
                },
            };
            action.targets.push(parentTarget);
        }
        await this.editorEngine.action.run(action);
        await view.clearFreeMove(domId, start.parentMadeRelative ? (start.parent?.domId ?? null) : null);
    }

    async endAllDrag() {
        const promises: Promise<unknown>[] = [];

        this.editorEngine.frames.getAll().forEach((frameData) => {
            try {
                if (!frameData.view) {
                    console.error('No frame view found');
                    return;
                }
                const promise = frameData.view.endAllDrag() as Promise<unknown>;
                promises.push(promise);
            } catch (error) {
                console.error('Error in endAllDrag:', error);
            }
        });

        await Promise.all(promises);
    }

    async moveSelected(direction: 'up' | 'down') {
        const selected = this.editorEngine.elements.selected;
        if (selected.length === 1 && selected[0]) {
            await this.shiftElement(selected[0], direction);
        } else {
            if (selected.length > 1) {
                console.error('Multiple elements selected, cannot shift');
            } else {
                console.error('No elements selected, cannot shift');
            }
        }
    }

    async shiftElement(element: DomElement, direction: 'up' | 'down'): Promise<void> {
        const frameData = this.editorEngine.frames.get(element.frameId);
        if (!frameData?.view) {
            return;
        }

        try {
            // Get current index and parent
            const currentIndex = await frameData.view.getElementIndex(element.domId);

            if (currentIndex === -1) {
                return;
            }

            const parent = await frameData.view.getParentElement(element.domId);
            if (!parent) {
                return;
            }

            // Get filtered children count for accurate index calculation
            const childrenCount = await frameData.view.getChildrenCount(parent.domId);

            // Calculate new index based on direction and bounds
            const newIndex =
                direction === 'up'
                    ? Math.max(0, currentIndex - 1)
                    : Math.min(childrenCount - 1, currentIndex + 1);

            if (newIndex === currentIndex) {
                return;
            }

            // Create and run move action
            const moveAction = this.createMoveAction(
                frameData.frame.id,
                element,
                parent,
                newIndex,
                currentIndex,
            );

            await this.editorEngine.action.run(moveAction);
        } catch (error) {
            console.error('Error shifting element:', error);
        }
    }

    createMoveAction(
        frameId: string,
        child: DomElement,
        parent: DomElement,
        newIndex: number,
        originalIndex: number,
    ): MoveElementAction {
        return {
            type: 'move-element',
            location: {
                type: 'index',
                targetDomId: parent.domId,
                targetOid: parent.instanceId ?? parent.oid,
                index: newIndex,
                originalIndex: originalIndex,
            },
            targets: [
                {
                    frameId: frameId,
                    branchId: child.branchId,
                    domId: child.domId,
                    oid: child.instanceId ?? child.oid,
                },
            ],
        };
    }

    clear() {
        if (this.dragPreparationTimer) {
            clearTimeout(this.dragPreparationTimer);
            this.dragPreparationTimer = null;
        }
        this.state = null;
    }
}
