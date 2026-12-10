import { useEditorEngine } from '@/components/store/editor';
import { SANDBOX_HEARTBEAT_MS } from '@/server/api/routers/usage/sandbox-sessions';
import { api } from '@/trpc/react';
import { useEffect } from 'react';

/**
 * While the project is open, tell the server every minute that its sandbox is in use, so running
 * time can be metered per user. The sandbox runs whether or not the tab is visible, so hidden
 * tabs keep beating too (browsers slow timers there to about once a minute, which is enough).
 */
export function useSandboxMetering(isProjectReady: boolean) {
    const editorEngine = useEditorEngine();
    const { mutate: heartbeat } = api.usage.sandboxHeartbeat.useMutation();

    useEffect(() => {
        if (!isProjectReady) return;
        const beat = () => {
            const sandboxId = editorEngine.branches.activeBranch?.sandbox.id;
            if (!sandboxId) return;
            heartbeat({ projectId: editorEngine.projectId, sandboxId });
        };
        beat();
        const timer = setInterval(beat, SANDBOX_HEARTBEAT_MS);
        return () => clearInterval(timer);
    }, [isProjectReady, editorEngine, heartbeat]);
}
