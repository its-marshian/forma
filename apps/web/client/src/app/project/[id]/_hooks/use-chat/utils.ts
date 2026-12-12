import type { EditorEngine } from '@/components/store/editor/engine';
import { type ChatMessage, type GitMessageCheckpoint, type MessageContext, MessageCheckpointType } from "@onlook/models";
import { v4 as uuidv4 } from 'uuid';

export const prepareMessagesForSuggestions = (messages: ChatMessage[]) => {
    return messages.slice(-5).map((message) => ({
        role: message.role,
        content: message.parts.map((p) => {
            if (p.type === 'text') {
                return p.text;
            }
            return '';
        }).join(''),
    }));
};

export const getUserChatMessageFromString = (
    content: string,
    context: MessageContext[],
    conversationId: string,
    id?: string,
): ChatMessage => {
    return {
        id: id ?? uuidv4(),
        role: 'user',
        parts: [{ type: 'text', text: content }],
        metadata: {
            context,
            checkpoints: [],
            createdAt: new Date(),
            conversationId,
        },
    }
}

export async function createCheckpointsForAllBranches(
    editorEngine: EditorEngine,
    commitMessage: string,
): Promise<GitMessageCheckpoint[]> {
    const checkpoints: GitMessageCheckpoint[] = [];

    for (const branch of editorEngine.branches.allBranches) {
        const branchData = editorEngine.branches.getBranchDataById(branch.id);
        if (!branchData) {
            continue;
        }

        const result = await branchData.sandbox.gitManager.createCommit(commitMessage);

        if (result.success) {
            const commits = branchData.sandbox.gitManager.commits;
            const latestCommit = commits?.[0];
            if (latestCommit) {
                checkpoints.push({
                    type: MessageCheckpointType.GIT,
                    oid: latestCommit.oid,
                    branchId: branch.id,
                    createdAt: new Date(),
                });
            }
        }
    }

    return checkpoints;
}

/** Sending must not wait long on git: without a "before" checkpoint the message just can't be undone. */
const BEFORE_CHECKPOINT_TIMEOUT_MS = 5000;

/**
 * Records the active branch's code just before a message is sent, so "Undo this change" can return
 * to it (plan 2B item 5). Reuses the latest commit when nothing changed since, to keep Versions tidy.
 */
export async function createBeforeCheckpoint(
    editorEngine: EditorEngine,
    content: string,
): Promise<GitMessageCheckpoint | null> {
    const branchId = editorEngine.branches.activeBranch.id;
    const git = editorEngine.branches.getBranchDataById(branchId)?.sandbox.gitManager;
    if (!git) return null;

    const record = async (): Promise<GitMessageCheckpoint | null> => {
        const status = await git.getStatus();
        if (status && status.files.length > 0) {
            const result = await git.createCommit(`Before: ${content}`);
            if (!result.success) return null;
        } else if (!git.commits?.length) {
            await git.listCommits();
        }
        const oid = git.commits?.[0]?.oid;
        return oid
            ? { type: MessageCheckpointType.GIT_BEFORE, oid, branchId, createdAt: new Date() }
            : null;
    };

    try {
        return await Promise.race([
            record(),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), BEFORE_CHECKPOINT_TIMEOUT_MS)),
        ]);
    } catch (error) {
        console.error('Failed to record the code before sending', error);
        return null;
    }
}
