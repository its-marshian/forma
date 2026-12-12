import { useEditorEngine } from '@/components/store/editor';
import { DefaultSettings } from '@onlook/constants';
import type { Frame } from '@onlook/models';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import type { MouseEvent } from 'react';

enum HandleType {
    Right = 'right',
    Bottom = 'bottom',
}

export const ResizeHandles = observer((
    { frame, setIsResizing }: { frame: Frame, setIsResizing: (isResizing: boolean) => void }) => {
    const editorEngine = useEditorEngine();
    // TODO implement aspect ratio lock
    const aspectRatioLocked = false;
    const lockedPreset = false;

    const startResize = (e: MouseEvent, types: HandleType[]) => {
        e.preventDefault();
        e.stopPropagation();
        setIsResizing(true);

        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = frame.dimension.width;
        const startHeight = frame.dimension.height;
        const aspectRatio = startWidth / startHeight;

        const resize = (e: MouseEvent) => {
            const scale = editorEngine.canvas.scale;
            let widthDelta = types.includes(HandleType.Right) ? (e.clientX - startX) / scale : 0;
            let heightDelta = types.includes(HandleType.Bottom) ? (e.clientY - startY) / scale : 0;

            let newWidth = startWidth + widthDelta;
            let newHeight = startHeight + heightDelta;

            const minWidth = parseInt(DefaultSettings.MIN_DIMENSIONS.width);
            const minHeight = parseInt(DefaultSettings.MIN_DIMENSIONS.height);

            if (aspectRatioLocked) {
                if (types.includes(HandleType.Right) && !types.includes(HandleType.Bottom)) {
                    newHeight = newWidth / aspectRatio;
                } else if (!types.includes(HandleType.Right) && types.includes(HandleType.Bottom)) {
                    newWidth = newHeight * aspectRatio;
                } else {
                    if (Math.abs(widthDelta) > Math.abs(heightDelta)) {
                        newHeight = newWidth / aspectRatio;
                    } else {
                        newWidth = newHeight * aspectRatio;
                    }
                }

                if (newWidth < minWidth) {
                    newWidth = minWidth;
                    newHeight = newWidth / aspectRatio;
                }
                if (newHeight < minHeight) {
                    newHeight = minHeight;
                    newWidth = newHeight * aspectRatio;
                }
            } else {
                newWidth = Math.max(newWidth, minWidth);
                newHeight = Math.max(newHeight, minHeight);
            }

            editorEngine.frames.updateAndSaveToStorage(frame.id, { dimension: { width: Math.round(newWidth), height: Math.round(newHeight) } });
            editorEngine.overlay.undebouncedRefresh();
        };

        const stopResize = (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setIsResizing(false);
            window.removeEventListener('mousemove', resize as unknown as EventListener);
            window.removeEventListener('mouseup', stopResize as unknown as EventListener);
        };

        window.addEventListener('mousemove', resize as unknown as EventListener);
        window.addEventListener('mouseup', stopResize as unknown as EventListener);
    };

    // Figma-style: invisible grab zones on the right and bottom edges, and a small square handle at
    // the corner while the frame is selected. Sizes stay constant on screen at any zoom.
    const scale = editorEngine.canvas.scale;
    const isSelected = editorEngine.frames.isSelected(frame.id);
    const zone = 8 / scale;
    const handle = 8 / scale;

    return (
        <div className="pointer-events-none absolute inset-0">
            <div
                className={cn('pointer-events-auto absolute left-0 w-full', lockedPreset ? 'cursor-not-allowed' : 'cursor-s-resize')}
                style={{ bottom: -zone / 2, height: zone }}
                onMouseDown={(e) => startResize(e, [HandleType.Bottom])}
            />
            <div
                className={cn('pointer-events-auto absolute top-0 h-full', lockedPreset ? 'cursor-not-allowed' : 'cursor-e-resize')}
                style={{ right: -zone / 2, width: zone }}
                onMouseDown={(e) => startResize(e, [HandleType.Right])}
            />
            <div
                className={cn(
                    'pointer-events-auto absolute border-straw-400 bg-background',
                    lockedPreset ? 'cursor-not-allowed' : 'cursor-se-resize',
                    !isSelected && 'opacity-0',
                )}
                style={{
                    right: -handle / 2,
                    bottom: -handle / 2,
                    width: handle,
                    height: handle,
                    borderWidth: 1.5 / scale,
                }}
                onMouseDown={(e) => startResize(e, [HandleType.Right, HandleType.Bottom])}
            />
        </div>
    );
});
