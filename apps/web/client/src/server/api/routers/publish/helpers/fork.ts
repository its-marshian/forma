import type { Provider } from '@onlook/code-provider';
import { DaytonaProvider } from '@onlook/code-provider/src/providers/daytona';
import { connectToSandbox, createSandbox, isDaytonaSandbox } from '@/server/sandbox-host';

/**
 * Copy the project's sandbox into a throwaway build sandbox and connect to it.
 * Call `dispose()` when done: it disconnects and, on Daytona, deletes the build sandbox.
 */
export async function forkBuildSandbox(
    sandboxId: string,
    userId: string,
    deploymentId: string,
): Promise<{ provider: Provider; sandboxId: string; dispose: () => Promise<void> }> {
    const { sandboxId: buildSandboxId } = await createSandbox({
        sourceId: sandboxId,
        title: 'Deployment Fork of ' + sandboxId,
        description: 'Forked sandbox for deployment',
        tags: ['deployment', 'preview', userId, deploymentId],
    });

    const provider = await connectToSandbox(buildSandboxId, userId);

    return {
        provider,
        sandboxId: buildSandboxId,
        dispose: async () => {
            await provider.destroy().catch(() => {});
            if (isDaytonaSandbox(buildSandboxId)) {
                await DaytonaProvider.deleteSandbox(buildSandboxId).catch((error: unknown) =>
                    console.error(`Failed to delete build sandbox ${buildSandboxId}`, error),
                );
            }
        },
    };
}
