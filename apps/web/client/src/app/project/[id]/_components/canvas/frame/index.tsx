import { useEditorEngine } from '@/components/store/editor';
import { PreloadScriptState } from '@/components/store/editor/sandbox';
import { DEFAULT_EDGE_COLORS, phoneChromeFor, type EdgeColors } from '@/utils/phone-chrome';
import { RouterType, type Frame } from '@onlook/models';
import { colors } from '@onlook/ui/tokens';
import { observer } from 'mobx-react-lite';
import { useRef, useState } from 'react';
import { RightClickMenu } from '../../right-click-menu';
import { GestureScreen } from './gesture';
import { PhoneHomeIndicator, PhoneStatusBar } from './phone-chrome';
import { ResizeHandles } from './resize-handles';
import { StartupProgress, type StartupStep } from './startup-progress';
import { TopBar } from './top-bar';
import { useFrameReload } from './use-frame-reload';
import { useSandboxTimeout } from './use-sandbox-timeout';
import { FrameComponent, type IFrameView } from './view';

export const FrameView = observer(({ frame, isInDragSelection = false }: { frame: Frame; isInDragSelection?: boolean }) => {
    const editorEngine = useEditorEngine();
    const iFrameRef = useRef<IFrameView>(null);
    const [isResizing, setIsResizing] = useState(false);
    const [edgeColors, setEdgeColors] = useState<EdgeColors>(DEFAULT_EDGE_COLORS);

    const {
        reloadKey,
        immediateReload,
        handleConnectionFailed,
        handleConnectionSuccess,
        getPenpalTimeout,
    } = useFrameReload();

    const { hasTimedOut, isConnecting } = useSandboxTimeout(frame, handleConnectionFailed);

    const isSelected = editorEngine.frames.isSelected(frame.id);
    const branchData = editorEngine.branches.getBranchDataById(frame.branchId);
    const preloadScriptReady = branchData?.sandbox?.preloadScriptState === PreloadScriptState.INJECTED;
    const isFrameReady = preloadScriptReady && !(isConnecting && !hasTimedOut);
    // Mobile apps: phone-sized screens look like a phone, and the app gets the safe area only.
    const chrome = phoneChromeFor(frame.dimension, branchData?.sandbox.routerConfig?.type === RouterType.EXPO);

    const startupStep: StartupStep = !branchData?.sandbox.session.provider
        ? 'connect'
        : !preloadScriptReady
          ? 'files'
          : 'open';

    return (
        <div
            className="flex flex-col fixed"
            style={{ transform: `translate(${frame.position.x}px, ${frame.position.y}px)` }}
        >
            <RightClickMenu>
                <TopBar frame={frame} isInDragSelection={isInDragSelection} />
            </RightClickMenu>
            <div
                className="relative"
                style={{
                    borderRadius: chrome?.radius ?? 0,
                    // Figma-style: a thin outline only when selected; square corners except phone frames.
                    outline: isSelected
                        ? `${1.5 / editorEngine.canvas.scale}px solid ${colors.straw[400]}`
                        : isInDragSelection
                            ? `${1.5 / editorEngine.canvas.scale}px solid ${colors.straw[600]}`
                            : 'none',
                }}
            >
                <ResizeHandles frame={frame} setIsResizing={setIsResizing} />
                <div
                    className={chrome ? 'flex flex-col overflow-hidden' : undefined}
                    style={chrome ? { borderRadius: chrome.radius } : undefined}
                >
                    {chrome && <PhoneStatusBar chrome={chrome} background={edgeColors.top} />}
                    <FrameComponent
                        key={reloadKey}
                        frame={frame}
                        reloadIframe={immediateReload}
                        onConnectionFailed={handleConnectionFailed}
                        onConnectionSuccess={handleConnectionSuccess}
                        penpalTimeoutMs={getPenpalTimeout()}
                        isInDragSelection={isInDragSelection}
                        phoneChrome={chrome}
                        onEdgeColors={setEdgeColors}
                        ref={iFrameRef}
                    />
                    {chrome && <PhoneHomeIndicator chrome={chrome} background={edgeColors.bottom} />}
                </div>
                <GestureScreen frame={frame} isResizing={isResizing} />

                {!isFrameReady && (
                    <div
                        className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50"
                        style={{
                            width: frame.dimension.width,
                            height: frame.dimension.height,
                        }}
                    >
                        <div
                            className="flex flex-col items-center text-foreground"
                            style={{
                                transform: `scale(${1 / editorEngine.canvas.scale})`,
                                width: `${frame.dimension.width * editorEngine.canvas.scale}px`,
                                maxWidth: `${frame.dimension.width * editorEngine.canvas.scale}px`,
                                padding: '0 16px'
                            }}
                        >
                            <StartupProgress
                                current={startupStep}
                                hasTimedOut={hasTimedOut}
                                onReload={() => window.location.reload()}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
});
