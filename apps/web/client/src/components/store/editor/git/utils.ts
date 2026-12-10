import type { GitMessageCheckpoint } from '@onlook/models';
import { transKeys } from '@/i18n/keys';
import { st } from '@/i18n/store-translator';
import { toast } from '@onlook/ui/sonner';

import type { EditorEngine } from '../engine';
import { friendlyError } from '@/utils/friendly-error';

export const BACKUP_COMMIT_MESSAGE = 'Save before restoring backup';

export interface RestoreResult {
    success: boolean;
    error?: string;
}

/**
 * Restore a branch to a specific checkpoint
 * - Creates a backup commit before restoring
 * - Restores the branch to the checkpoint's commit
 * - Shows appropriate toast notifications
 * - Falls back to active branch for legacy checkpoints without branchId
 */
export async function restoreCheckpoint(
    checkpoint: GitMessageCheckpoint,
    editorEngine: EditorEngine,
    { silent = false }: { silent?: boolean } = {},
): Promise<RestoreResult> {
    try {
        // Fall back to active branch for legacy checkpoints
        const targetBranchId = checkpoint.branchId ?? editorEngine.branches.activeBranch.id;
        const branchData = editorEngine.branches.getBranchDataById(targetBranchId);

        if (!branchData) {
            if (!silent) toast.error(st()(transKeys.editor.git.branchNotFound));
            return { success: false, error: 'Branch not found' };
        }

        // Save current state before restoring
        const saveResult = await branchData.sandbox.gitManager.createCommit(BACKUP_COMMIT_MESSAGE);
        if (!saveResult.success && !silent) {
            toast.warning(st()(transKeys.editor.git.saveBeforeRestoreFailed));
        }

        // Restore to the specified commit
        const restoreResult = await branchData.sandbox.gitManager.restoreToCommit(checkpoint.oid);

        if (!restoreResult.success) {
            throw new Error(restoreResult.error || 'Failed to restore commit');
        }

        await branchData.sandbox.gitManager.listCommits();

        const branchName =
            editorEngine.branches.getBranchById(targetBranchId)?.name || targetBranchId;
        if (!silent) {
            toast.success(st()(transKeys.editor.git.restored), {
                description: st()(transKeys.editor.git.restoredDescription, { name: branchName }),
            });
        }

        return { success: true };
    } catch (error) {
        console.error('Failed to restore checkpoint:', error);
        const errorMessage = friendlyError(error);
        if (!silent) {
            toast.error(st()(transKeys.editor.git.restoreFailed), {
                description: errorMessage,
            });
        }
        return { success: false, error: errorMessage };
    }
}
