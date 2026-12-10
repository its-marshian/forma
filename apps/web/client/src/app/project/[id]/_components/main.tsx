'use client';

import { useEditorEngine } from '@/components/store/editor';
import { trackJourney } from '@/utils/analytics/journey';
import { Workspace } from '@/components/store/editor/state';
import { transKeys } from '@/i18n/keys';
import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { SettingsModalWithProjects } from '@/components/ui/settings-modal/with-project';
import { EditorAttributes } from '@onlook/constants';
import { EditorMode } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { TooltipProvider } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useSandboxMetering } from '../_hooks/use-sandbox-metering';
import { useStartProject } from '../_hooks/use-start-project';
import { BottomBar } from './bottom-bar';
import { Canvas } from './canvas';
import { FreePlacementHint } from './canvas/free-placement-hint';
import { DevicePreview } from './device-preview';
import { LeftPanel } from './left-panel';
import { FirstRunTour } from './onboarding/first-run-tour';
import { SimpleSidePanel } from './library/side-panel';
import { RightPanel } from './right-panel';
import { TopBar } from './top-bar';

export const Main = observer(() => {
    const router = useRouter();
    const editorEngine = useEditorEngine();
    const { isProjectReady, error } = useStartProject();
    useSandboxMetering(isProjectReady);
    const t = useTranslations();

    // Open the canvas with the page large and centred between the panels, once per visit.
    const frameCount = editorEngine.frames.getAll().length;
    const hasFitted = useRef(false);
    useEffect(() => {
        if (!isProjectReady || frameCount === 0 || hasFitted.current) return;
        trackJourney('editor_ready', { screens: frameCount });
        hasFitted.current = true;
        // After the saved canvas position is applied.
        const timer = setTimeout(() => editorEngine.canvas.fitToView(), 300);
        return () => clearTimeout(timer);
    }, [isProjectReady, frameCount, editorEngine]);

    // Each workspace has its own panels, so re-fit the screens into the space left between them.
    const currentWorkspace = editorEngine.state.workspace;
    const lastWorkspace = useRef(currentWorkspace);
    useEffect(() => {
        if (lastWorkspace.current === currentWorkspace) return;
        lastWorkspace.current = currentWorkspace;
        editorEngine.canvas.fitToView();
    }, [currentWorkspace, editorEngine]);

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
        // The detail is logged by useStartProject; people see what to do next.
        return (
            <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 px-6 text-center">
                <Icons.ExclamationTriangle className="h-6 w-6 text-foreground-primary" />
                <div className="flex max-w-md flex-col gap-1">
                    <p className="text-xl text-foreground-primary">{t(transKeys.errors.startTitle)}</p>
                    <p className="text-small text-foreground-secondary">{t(transKeys.errors.startDescription)}</p>
                </div>
                <div className="flex gap-2">
                    <Button onClick={() => window.location.reload()}>{t(transKeys.errors.tryAgain)}</Button>
                    <Button variant="outline" onClick={() => router.push('/')}>
                        {t(transKeys.errors.goHome)}
                    </Button>
                </div>
            </div>
        );
    }

    if (!isProjectReady) {
        return (
            <div className="h-screen w-screen flex items-center justify-center gap-2">
                <Icons.LoadingSpinner className="h-6 w-6 animate-spin text-foreground-primary" />
                <div className="text-xl">{t(transKeys.errors.loadingProject)}</div>
            </div>
        );
    }

    const workspace = editorEngine.state.workspace;
    const isSimple = workspace === Workspace.SIMPLE;
    const isPreview = editorEngine.state.editorMode === EditorMode.PREVIEW;
    const showDesignTools = !isSimple && !isPreview;
    const showCanvas = !isPreview;
    const exitPreview = () => {
        editorEngine.state.editorMode = EditorMode.DESIGN;
    };

    return (
        <TooltipProvider>
            <div className="h-screen w-screen flex flex-row select-none relative overflow-hidden">
                {/* One canvas for both workspaces; it stays mounted (hidden) in Preview so frames keep their connection. */}
                <div className={cn('flex flex-grow', !showCanvas && 'invisible pointer-events-none')}>
                    <Canvas />
                </div>

                {/* Simple keeps a top bar; Advanced is Figma-style, with the project and actions in the side panels. */}
                {isSimple && (
                    <div className="absolute top-0 w-full z-[60]">
                        <TopBar />
                    </div>
                )}

                {/* Advanced: layers on the left, properties and chat on the right, both full height */}
                <div className={cn('absolute top-0 left-0 h-full z-50', !showDesignTools && 'hidden')}>
                    <LeftPanel />
                </div>
                {!isSimple && (
                    <div className={cn('absolute top-0 right-0 h-full z-50', isPreview && 'hidden')}>
                        <RightPanel />
                    </div>
                )}

                {/* Simple: library and pages on the left, the canvas in the middle, chat and plain controls on the right */}
                {isSimple && !isPreview && (
                    <>
                        <div className="absolute top-10 bottom-0 left-0 z-50" data-tour="side-panel">
                            <SimpleSidePanel />
                        </div>
                        <div className="absolute top-10 bottom-0 right-0 z-50" data-tour="chat">
                            <RightPanel simple />
                        </div>
                        <FirstRunTour ready={isProjectReady} />
                    </>
                )}

                {/* Preview shows the app in a device frame */}
                {isPreview && (
                    <div className={cn('absolute inset-x-0 bottom-0 z-[60]', isSimple ? 'top-10' : 'top-0')}>
                        <DevicePreview onExit={exitPreview} />
                    </div>
                )}

                {showCanvas && <FreePlacementHint />}
                {showCanvas && <BottomBar showCodeToggle={!isSimple} />}
            </div>
            <SettingsModalWithProjects />
            <SubscriptionModal />
        </TooltipProvider>
    );
});
