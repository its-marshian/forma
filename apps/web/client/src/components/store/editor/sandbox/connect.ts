import type { SandboxSession } from '@/server/sandbox-host';
import { CodeProvider, createCodeProviderClient, type Provider } from '@onlook/code-provider';

/**
 * Connect the browser to a sandbox on whichever host it lives on.
 * `startSession` is the `sandbox.start` mutation; it is called again on reconnects.
 */
export async function connectSandboxProvider({
    sandboxId,
    userId,
    startSession,
    keepActiveWhileConnected,
}: {
    sandboxId: string;
    userId?: string;
    startSession: (sandboxId: string) => Promise<SandboxSession>;
    keepActiveWhileConnected?: boolean;
}): Promise<Provider> {
    const first = await startSession(sandboxId);
    let pending: SandboxSession | null = first;
    // Reuse the first session for the initial connect instead of starting the sandbox twice.
    const nextSession = async (id: string) => {
        const session = pending ?? (await startSession(id));
        pending = null;
        return session;
    };

    if (first.provider === CodeProvider.Daytona) {
        return createCodeProviderClient(CodeProvider.Daytona, {
            providerOptions: {
                latheAgent: {
                    sandboxId,
                    getSession: async (id) => {
                        const result = await nextSession(id);
                        if (result.provider !== CodeProvider.Daytona) {
                            throw new Error(`Sandbox ${id} is not on Daytona`);
                        }
                        return result.session;
                    },
                },
            },
        });
    }

    return createCodeProviderClient(CodeProvider.CodeSandbox, {
        providerOptions: {
            codesandbox: {
                sandboxId,
                userId,
                initClient: true,
                keepActiveWhileConnected,
                getSession: async (id) => {
                    const result = await nextSession(id);
                    if (result.provider !== CodeProvider.CodeSandbox) {
                        throw new Error(`Sandbox ${id} is not on CodeSandbox`);
                    }
                    return result.session;
                },
            },
        },
    });
}
