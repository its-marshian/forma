'use client';

import { useEditorEngine } from '@/components/store/editor';
import { Workspace } from '@/components/store/editor/state';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { SettingsModalWithProjects } from '@/components/ui/settings-modal/with-project';
import { EditorAttributes } from '@onlook/constants';
import { EditorMode } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { TooltipProvider } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useStartProject } from '../_hooks/use-start-project';
import { BottomBar } from './bottom-bar';
import { Canvas } from './canvas';
import { FreePlacementHint } from './canvas/free-placement-hint';
import { DevicePreview } from './device-preview';
import { LeftPanel } from './left-panel';
import { AutonomousSidePanel } from './library/autonomous-panel';
import { RightPanel } from './right-panel';
import { TopBar } from './top-bar';

export const Main = observer(() => {
    const router = useRouter();
    const editorEngine = useEditorEngine();
    const { isProjectReady, error } = useStartProject();

    // Open the canvas with the page large and centred between the panels, once per visit.
    const frameCount = editorEngine.frames.getAll().length;
    const hasFitted = useRef(false);
    useEffect(() => {
        if (!isProjectReady || frameCount === 0 || hasFitted.current) return;
        hasFitted.current = true;
        // After the saved canvas position is applied.
        const timer = setTimeout(() => editorEngine.canvas.fitToView(), 300);
        return () => clearTimeout(timer);
    }, [isProjectReady, frameCount, editorEngine]);

    useEffect(() => {
        function handleGlobalWheel(event: WheelEvent) {
            if (!(event.ctrlKey || event.metaKey)) {
                return;
            }

            const canvasContainer = document.getElementById(
                EditorAttributes.CANVAS_CONTAINER_ID,
            );
            if (canvasContainer?.contains(event.target as Node | null)) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
        }

        window.addEventListener('wheel', handleGlobalWheel, { passive: false });
        return () => {
            window.removeEventListener('wheel', handleGlobalWheel);
        };
    }, []);

    if (error) {
        return (
            <div className="h-screen w-screen flex items-center justify-center gap-2 flex-col">
                <div className="flex flex-row items-center justify-center gap-2">
                    <Icons.ExclamationTriangle className="h-6 w-6 text-foreground-primary" />
                    <div className="text-xl">Error starting project: {error}</div>
                </div>
                <Button onClick={() => {
                    router.push('/');
                }}>
                    Go to home
                </Button>
            </div>
        );
    }

    if (!isProjectReady) {
        return (
            <div className="h-screen w-screen flex items-center justify-center gap-2">
                <Icons.LoadingSpinner className="h-6 w-6 animate-spin text-foreground-primary" />
                <div className="text-xl">Loading project...</div>
            </div>
        );
    }

    const workspace = editorEngine.state.workspace;
    const isAutonomous = workspace === Workspace.AUTONOMOUS;
    const isPreview = editorEngine.state.editorMode === EditorMode.PREVIEW;
    const showDesignTools = !isAutonomous && !isPreview;
    const exitPreview = () => {
        editorEngine.state.editorMode = EditorMode.DESIGN;
    };

    return (
        <TooltipProvider>
            <div className="h-screen w-screen flex flex-row select-none relative overflow-hidden">
                {/* The canvas stays mounted (hidden) outside Design so frames keep their editor connection. */}
                <div className={cn('flex flex-grow', !showDesignTools && 'invisible pointer-events-none')}>
                    <Canvas />
                </div>

                {/* Autonomous keeps a top bar; Design is Figma-style, with the project and actions in the side panels. */}
                {isAutonomous && (
                    <div className="absolute top-0 w-full z-[60]">
                        <TopBar />
                    </div>
                )}

                {/* Design: layers on the left, properties and chat on the right, both full height */}
                <div className={cn('absolute top-0 left-0 h-full z-50', !showDesignTools && 'hidden')}>
                    <LeftPanel />
                </div>
                {!isAutonomous && (
                    <div className={cn('absolute top-0 right-0 h-full z-50', isPreview && 'hidden')}>
                        <RightPanel />
                    </div>
                )}

                {/* Autonomous: library and pages on the left, the live app in the middle, chat on the right */}
                {isAutonomous && (
                    <div className="absolute inset-x-0 top-10 bottom-0 z-50 flex bg-background">
                        {!isPreview && (
                            <div className="h-full shrink-0">
                                <AutonomousSidePanel />
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <DevicePreview onExit={isPreview ? exitPreview : undefined} />
                        </div>
                        {!isPreview && (
                            <div className="h-full shrink-0">
                                <RightPanel chatOnly />
                            </div>
                        )}
                    </div>
                )}

                {/* Design: Preview shows the app in a device frame */}
                {!isAutonomous && isPreview && (
                    <div className="absolute inset-0 z-[60]">
                        <DevicePreview onExit={exitPreview} />
                    </div>
                )}

                {showDesignTools && <FreePlacementHint />}
                {showDesignTools && <BottomBar />}
            </div>
            <SettingsModalWithProjects />
            <SubscriptionModal />
        </TooltipProvider>
    );
});
