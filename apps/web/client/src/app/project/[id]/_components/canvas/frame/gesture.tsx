import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { env } from '@/env';
import { trackJourney } from '@/utils/analytics/journey';
import { useEditorEngine } from '@/components/store/editor';
import { isPlainTextInCode } from '@/components/store/editor/code/attributes';
import { readBrandKit } from '@/components/store/editor/code/brand-kit';
import type { FrameData } from '@/components/store/editor/frames';
import { RightPanelTab } from '@/components/store/editor/state';
import { getRelativeMousePositionToFrameView } from '@/components/store/editor/overlay/utils';
import type { DomElement, ElementPosition, Frame } from '@onlook/models';
import { EditorMode, InsertMode, MouseAction } from '@onlook/models';
import { toast } from '@onlook/ui/sonner';
import { cn } from '@onlook/ui/utils';
import throttle from 'lodash/throttle';
import { observer } from 'mobx-react-lite';
import { useCallback, useEffect, useMemo } from 'react';
import { withFormActions } from '@/utils/library/forms';
import { NATIVE_COMPONENTS, NATIVE_DRAG_TYPE, type NativeComponentId } from '../../library/native-components';
import { LIBRARY_BLOCK_DRAG_TYPE, LIBRARY_DRAG_TYPE, SECTIONS, withBrandTokens, withFormEndpoint, type SectionId } from '../../library/sections';
import { RightClickMenu } from '../../right-click-menu';
import { friendlyError } from '@/utils/friendly-error';

export const GestureScreen = observer(({ frame, isResizing }: { frame: Frame, isResizing: boolean }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();

    const getFrameData: () => FrameData | null = useCallback(() => {
        return editorEngine.frames.get(frame.id);
    }, [editorEngine.frames, frame.id]);

    const getRelativeMousePosition = useCallback(
        (e: React.MouseEvent<HTMLDivElement>): ElementPosition => {
            const frameData = getFrameData();
            if (!frameData?.view) {
                return { x: 0, y: 0 };
            }
            return getRelativeMousePositionToFrameView(e, frameData.view);
        },
        [getFrameData],
    );

    const handleMouseEvent = useCallback(
        async (e: React.MouseEvent<HTMLDivElement>, action: MouseAction) => {
            try {
                const frameData = getFrameData();
                if (!frameData?.view) {
                    throw new Error('Frame view not found');
                }
                const pos = getRelativeMousePosition(e);
                const shouldGetStyle = [MouseAction.MOUSE_DOWN, MouseAction.DOUBLE_CLICK].includes(
                    action,
                );
                const el: DomElement = await frameData.view.getElementAtLoc(
                    pos.x,
                    pos.y,
                    shouldGetStyle,
                );
                if (!el) {
                    throw new Error('No element found');
                }

                switch (action) {
                    case MouseAction.MOVE:
                        editorEngine.elements.mouseover(el);
                        if (e.altKey) {
                            if (editorEngine.state.insertMode !== InsertMode.INSERT_IMAGE) {
                                editorEngine.overlay.showMeasurement();
                            }
                        } else {
                            editorEngine.overlay.removeMeasurement();
                        }
                        break;
                    case MouseAction.MOUSE_DOWN:
                        if (el.tagName.toLocaleLowerCase() === 'body') {
                            editorEngine.frames.select([frame], e.shiftKey);
                            return;
                        }
                        // Ignore right-clicks
                        if (e.button == 2) {
                            break;
                        }
                        if (editorEngine.text.isEditing) {
                            await editorEngine.text.end();
                        }
                        if (e.shiftKey) {
                            editorEngine.elements.shiftClick(el);
                        } else {
                            editorEngine.elements.click([el]);
                            // Drag to reorder in the layout; hold Alt to place it freely.
                            // Free placement (Alt-drag) breaks phone layouts, so it is an Advanced-only tool.
                            editorEngine.move.startDragPreparation(el, pos, frameData, e.altKey && editorEngine.state.isAdvanced);
                        }
                        break;
                    case MouseAction.DOUBLE_CLICK: {
                        // Plain text is typed in place, in both workspaces (plan 2B item 3).
                        if (await isPlainTextInCode(editorEngine, el)) {
                            await editorEngine.text.start(el, frameData.view);
                            break;
                        }
                        if (!editorEngine.state.isAdvanced) {
                            // Simple has no code panel: show the plain controls for what was clicked.
                            editorEngine.elements.click([el]);
                            editorEngine.state.rightPanelTab = RightPanelTab.DESIGN;
                            break;
                        }
                        if (el.oid) {
                            editorEngine.ide.openCodeBlock(el.oid);
                        } else {
                            toast.error(t(transKeys.editor.canvas.notInCode));
                            return;
                        }
                        break;
                    }
                }
            } catch (error) {
                console.error('Error handling mouse event:', error);
                return;
            }
        },
        [getRelativeMousePosition, editorEngine],
    );

    const throttledMouseMove = useMemo(() =>
        throttle(async (e: React.MouseEvent<HTMLDivElement>) => {
            // Skip hover events during drag selection
            if (editorEngine.state.isDragSelecting) {
                return;
            }
            if (editorEngine.move.state) {
                await editorEngine.move.drag(e, getRelativeMousePosition);
                return;
            }
            if (
                editorEngine.state.editorMode === EditorMode.DESIGN ||
                editorEngine.state.editorMode === EditorMode.CODE ||
                ((editorEngine.state.insertMode === InsertMode.INSERT_DIV ||
                    editorEngine.state.insertMode === InsertMode.INSERT_TEXT ||
                    editorEngine.state.insertMode === InsertMode.INSERT_IMAGE) &&
                    !editorEngine.insert.isDrawing)
            ) {
                await handleMouseEvent(e, MouseAction.MOVE);
            } else if (editorEngine.insert.isDrawing) {
                editorEngine.insert.draw(e);
            }
        }, 16),
        [editorEngine.state.isDragSelecting, editorEngine.state.editorMode, editorEngine.insert.isDrawing, getRelativeMousePosition, handleMouseEvent],
    );

    useEffect(() => {
        return () => {
            throttledMouseMove.cancel();
        };
    }, [throttledMouseMove]);

    const handleClick = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            editorEngine.frames.select([frame]);
        },
        [editorEngine.frames],
    );

    async function handleDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
        if (editorEngine.state.editorMode === EditorMode.PREVIEW) {
            return;
        }
        await handleMouseEvent(e, MouseAction.DOUBLE_CLICK);
    }

    async function handleMouseDown(e: React.MouseEvent<HTMLDivElement>) {
        if (editorEngine.state.editorMode === EditorMode.DESIGN || editorEngine.state.editorMode === EditorMode.CODE) {
            await handleMouseEvent(e, MouseAction.MOUSE_DOWN);
        } else if (
            editorEngine.state.insertMode === InsertMode.INSERT_DIV ||
            editorEngine.state.insertMode === InsertMode.INSERT_TEXT ||
            editorEngine.state.insertMode === InsertMode.INSERT_IMAGE
        ) {
            editorEngine.insert.start(e);
        }
    }

    async function handleMouseUp(e: React.MouseEvent<HTMLDivElement>) {
        const frameData = getFrameData();
        if (!frameData) {
            return;
        }

        const move = editorEngine.move;
        if (move.state) {
            throttledMouseMove.cancel();
            if (move.isDragInProgress) {
                await move.end(e);
            } else {
                // Released before moving: a plain click. Undo any reorder preparation.
                const prepared = move.shouldDrag && !move.state.free;
                move.cancelDragPreparation();
                if (prepared) {
                    await move.endAllDrag();
                }
            }
        }

        await editorEngine.insert.end(e, frameData.view);
    }

    const handleDragOver = async (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        await handleMouseEvent(e, MouseAction.MOVE);
    };

    const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();

        try {
            // A React Native building block from the Library panel (mobile apps).
            const nativeId = e.dataTransfer.getData(NATIVE_DRAG_TYPE);
            if (nativeId && nativeId in NATIVE_COMPONENTS) {
                const frameData = editorEngine.frames.get(frame.id);
                if (!frameData) {
                    throw new Error('Frame data not found');
                }
                await editorEngine.insert.insertSection(
                    frameData,
                    getRelativeMousePosition(e),
                    NATIVE_COMPONENTS[nativeId as NativeComponentId],
                );
                trackJourney('section_added', { section: `native-${nativeId}` });
                return;
            }

            // A piece from the library catalog (HyperUI and others): in the site's brand tokens if it has a kit.
            const blockId = e.dataTransfer.getData(LIBRARY_BLOCK_DRAG_TYPE);
            if (blockId) {
                const frameData = editorEngine.frames.get(frame.id);
                if (!frameData) {
                    throw new Error('Frame data not found');
                }
                const block = await editorEngine.library.getBlock(blockId);
                if (!block) {
                    throw new Error(`Library piece not found: ${blockId}`);
                }
                const piece = withFormEndpoint(
                    withFormActions(block.node),
                    new URL(`/api/forms/${editorEngine.projectId}`, env.NEXT_PUBLIC_SITE_URL).toString(),
                );
                await editorEngine.insert.insertSection(frameData, getRelativeMousePosition(e), piece);
                trackJourney('section_added', { section: blockId });
                return;
            }

            // A ready-made section from the Library panel.
            const sectionId = e.dataTransfer.getData(LIBRARY_DRAG_TYPE);
            if (sectionId && sectionId in SECTIONS) {
                const frameData = editorEngine.frames.get(frame.id);
                if (!frameData) {
                    throw new Error('Frame data not found');
                }
                const position = getRelativeMousePosition(e);
                const section = withFormEndpoint(
                    SECTIONS[sectionId as SectionId],
                    new URL(`/api/forms/${editorEngine.projectId}`, env.NEXT_PUBLIC_SITE_URL).toString(),
                );
                // Match the site's brand kit when it has one; otherwise keep the neutral look.
                const kit = await readBrandKit(editorEngine);
                await editorEngine.insert.insertSection(frameData, position, kit ? withBrandTokens(section) : section);
                trackJourney('section_added', { section: sectionId });
                return;
            }

            const propertiesData = e.dataTransfer.getData('application/json');
            if (!propertiesData) {
                throw new Error('No element properties in drag data');
            }

            const properties = JSON.parse(propertiesData);

            if (properties.type === 'image') {
                const frameData = editorEngine.frames.get(frame.id);
                if (!frameData) {
                    throw new Error('Frame data not found');
                }
                const dropPosition = getRelativeMousePosition(e);
                await editorEngine.insert.insertDroppedImage(frameData, dropPosition, properties, e.altKey && editorEngine.state.isAdvanced);
            } else {
                const frameData = editorEngine.frames.get(frame.id);
                if (!frameData) {
                    throw new Error('Frame data not found');
                }
                const dropPosition = getRelativeMousePosition(e);
                await editorEngine.insert.insertDroppedElement(frameData, dropPosition, properties);
            }

            editorEngine.state.editorMode = EditorMode.DESIGN;
            editorEngine.state.insertMode = null;
        } catch (error) {
            console.error('drop operation failed:', error);
            toast.error(t(transKeys.editor.canvas.dropFailed), {
                description: friendlyError(error),
            });
        }
    };

    const gestureScreenClassName = useMemo(() => {
        return cn(
            'absolute inset-0 bg-transparent',
            editorEngine.state.editorMode === EditorMode.PREVIEW && !isResizing
                ? 'hidden'
                : 'visible',
            editorEngine.state.insertMode === InsertMode.INSERT_DIV && 'cursor-crosshair',
            editorEngine.state.insertMode === InsertMode.INSERT_TEXT && 'cursor-text',
        );
    }, [editorEngine.state.editorMode, isResizing]);

    const handleMouseOut = () => {
        editorEngine.elements.clearHoveredElement();
        editorEngine.overlay.state.removeHoverRect();
    };

    return (
        <RightClickMenu>
            <div
                className={gestureScreenClassName}
                onClick={handleClick}
                onMouseOut={handleMouseOut}
                onMouseLeave={handleMouseUp}
                onMouseMove={throttledMouseMove}
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
                onDoubleClick={handleDoubleClick}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
            ></div>
        </RightClickMenu>
    );
});