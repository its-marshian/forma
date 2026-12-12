import { useEditorEngine } from '@/components/store/editor';
import type { Frame } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { inferPageFromUrl } from '@onlook/utility';
import { createMouseMoveHandler } from './helpers';
import { MobileCheckBadge } from './mobile-check';
import { NativeOnlyBadge } from './native-only';

export const TopBar = observer(
    ({ frame, isInDragSelection = false }: { frame: Frame; isInDragSelection?: boolean }) => {
        const editorEngine = useEditorEngine();
        const isSelected = editorEngine.frames.isSelected(frame.id);
        const topBarRef = useRef<HTMLDivElement>(null);
        const toolBarRef = useRef<HTMLDivElement>(null);
        const mouseDownRef = useRef<{ x: number; y: number; time: number } | null>(null);

        const handleMouseDown = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
            // Ignore right clicks or other button presses
            if (e.button !== 0) return;

            // Prevent text selection and default behaviors
            e.preventDefault();

            mouseDownRef.current = {
                x: e.clientX,
                y: e.clientY,
                time: Date.now()
            };

            // If not multiselect and the clicked frame is not selected, select it first
            if (!editorEngine.frames.isSelected(frame.id) && !e.shiftKey) {
                editorEngine.frames.select([frame], false);
            }

            // Capture the selected frames after a possible selection update
            const selectedFrames = editorEngine.frames.selected.map((frameData) => frameData.frame);
            const framesToMove = selectedFrames.length > 0 ? selectedFrames : [frame];

            createMouseMoveHandler(e, {
                editorEngine,
                selectedFrames: framesToMove,
                clearElements
            });
        };

        const clearElements = () => {
            editorEngine.elements.clear();
            editorEngine.overlay.clearUI();
        };

        const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
            if (!mouseDownRef.current) {
                return;
            }

            const currentTime = Date.now();
            const timeDiff = currentTime - mouseDownRef.current.time;
            const distance = Math.sqrt(
                Math.pow(e.clientX - mouseDownRef.current.x, 2) +
                Math.pow(e.clientY - mouseDownRef.current.y, 2)
            );

            // Don't register click if it was a long hold (>200ms) or significant movement (>5px)
            if (timeDiff > 200 || distance > 5) {
                mouseDownRef.current = null;
                return;
            }

            mouseDownRef.current = null;
            editorEngine.frames.select([frame], e.shiftKey);
        };

        const pageName = inferPageFromUrl(frame.url).name;
        const scale = editorEngine.canvas.scale;

        // Figma-style frame label: just the page name above the frame; drag it to move the frame,
        // click it to select. Reload and navigation live in the right-click menu and the Pages list.
        return (
            <div
                ref={topBarRef}
                className={cn(
                    'relative flex cursor-default flex-row items-end overflow-hidden',
                    isSelected
                        ? 'text-straw-400'
                        : isInDragSelection
                          ? 'text-straw-600'
                          : 'text-foreground-tertiary hover:text-foreground-secondary',
                )}
                style={{
                    height: `${24 / scale}px`,
                    width: `${frame.dimension.width}px`,
                    paddingBottom: `${6 / scale}px`,
                }}
                onMouseDown={handleMouseDown}
                onClick={handleClick}
            >
                <div
                    ref={toolBarRef}
                    className="flex items-center gap-1 whitespace-nowrap text-[12px] leading-none"
                    style={{ transform: `scale(${1 / scale})`, transformOrigin: 'left bottom' }}
                >
                    {isSelected && <Icons.Frame className="h-3 w-3" />}
                    <span className="truncate">{pageName}</span>
                </div>
                <div
                    className="ml-auto flex items-center text-[12px] leading-none"
                    style={{ transform: `scale(${1 / scale})`, transformOrigin: 'right bottom' }}
                >
                    <NativeOnlyBadge />
                    <MobileCheckBadge frameId={frame.id} />
                </div>
            </div>
        );
    });
