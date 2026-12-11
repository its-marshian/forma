import { type Action, type CodeDiffRequest, type FileToRequests } from '@onlook/models';
import { transKeys } from '@/i18n/keys';
import { st } from '@/i18n/store-translator';
import { toast } from '@onlook/ui/sonner';
import { assertNever } from '@onlook/utility';
import { makeAutoObservable } from 'mobx';
import { SerialQueue } from '@/utils/serial-queue';

import { type EditorEngine } from '@/components/store/editor/engine';
import {
    getEditTextRequests,
    getGroupRequests,
    getInsertImageRequests,
    getInsertRequests,
    getMoveRequests,
    getRemoveImageRequests,
    getRemoveRequests,
    getStyleRequests,
    getUngroupRequests,
    getWriteCodeRequests,
    processGroupedRequests,
} from './requests';
import { friendlyError } from '@/utils/friendly-error';

/** A file as one action changed it: enough to put it back exactly on undo. */
export interface WrittenFile {
    /** Null means the active branch. */
    branchId: string | null;
    path: string;
    original: string;
    generated: string;
}

export class CodeManager {
    /**
     * Every change reads a file, edits it and writes it back, so two at once (two quick style
     * edits) would each start from the same text and the second would erase the first. They run
     * one at a time instead.
     */
    private readonly writes = new SerialQueue();

    constructor(private editorEngine: EditorEngine) {
        makeAutoObservable<CodeManager, 'writes'>(this, { writes: false });
    }

    /** Writes the action's code change; returns the files it changed (empty on failure). */
    write(action: Action): Promise<WrittenFile[]> {
        return this.writes.run(() => this.writeNow(action));
    }

    private async writeNow(action: Action): Promise<WrittenFile[]> {
        try {
            // TODO: This is a hack to write code, we should refactor this
            if (action.type === 'write-code' && action.diffs[0]) {
                // Write-code actions don't have branch context, use active editor
                await this.editorEngine.fileSystem.writeFile(
                    action.diffs[0].path,
                    action.diffs[0].generated,
                );
                return [];
            }
            const requests = await this.collectRequests(action);
            return await this.writeRequest(requests);
        } catch (error) {
            console.error('Error writing requests:', error);
            toast.error(st()(transKeys.editor.code.writeFailed), {
                description: friendlyError(error),
            });
            this.editorEngine.branches.activeError.addCodeApplicationError(error instanceof Error ? error.message : 'Unknown error', action);
            return [];
        }
    }

    /**
     * Puts files back to one side of an earlier change, exactly as they were. Only when every file
     * still holds the other side (nothing else changed it since); otherwise writes nothing and
     * returns false, so the caller can fall back to replaying the action.
     */
    restoreFiles(files: WrittenFile[], to: 'original' | 'generated'): Promise<boolean> {
        if (files.length === 0) return Promise.resolve(false);
        return this.writes.run(() => this.restoreFilesNow(files, to));
    }

    private async restoreFilesNow(files: WrittenFile[], to: 'original' | 'generated'): Promise<boolean> {
        const editors = files.map((file) =>
            file.branchId
                ? this.editorEngine.branches.getBranchDataById(file.branchId)?.codeEditor
                : this.editorEngine.fileSystem,
        );
        for (const [index, file] of files.entries()) {
            const editor = editors[index];
            if (!editor) return false;
            const current = await editor.readFile(file.path);
            if (current !== (to === 'original' ? file.generated : file.original)) return false;
        }
        for (const [index, file] of files.entries()) {
            await editors[index]!.writeFile(file.path, file[to]);
        }
        return true;
    }

    async writeRequest(requests: CodeDiffRequest[]): Promise<WrittenFile[]> {
        const written: WrittenFile[] = [];
        const groupedRequests = await this.groupRequestByFile(requests);
        const codeDiffs = await processGroupedRequests(groupedRequests);
        for (const diff of codeDiffs) {
            const fileGroup = groupedRequests.get(diff.path);
            if (!fileGroup) {
                throw new Error(`No request group found for file: ${diff.path}`);
            }

            const firstRequest = Array.from(fileGroup.oidToRequest.values())[0];
            if (!firstRequest) {
                throw new Error(`No requests found in group for file: ${diff.path}`);
            }

            const branchData = this.editorEngine.branches.getBranchDataById(firstRequest.branchId);
            if (!branchData) {
                throw new Error(`Branch not found for ID: ${firstRequest.branchId}`);
            }

            await branchData.codeEditor.writeFile(diff.path, diff.generated);
            // Writing adds ids and formats, so keep what actually landed on disk.
            const saved = await branchData.codeEditor.readFile(diff.path);
            written.push({
                branchId: firstRequest.branchId,
                path: diff.path,
                original: fileGroup.content,
                generated: typeof saved === 'string' ? saved : diff.generated,
            });
        }
        return written;
    }

    private async collectRequests(action: Action): Promise<CodeDiffRequest[]> {
        switch (action.type) {
            case 'update-style':
                return await getStyleRequests(action);
            case 'insert-element':
                return await getInsertRequests(action);
            case 'move-element':
                return await getMoveRequests(action);
            case 'remove-element':
                return await getRemoveRequests(action);
            case 'edit-text':
                return await getEditTextRequests(action);
            case 'group-elements':
                return await getGroupRequests(action);
            case 'ungroup-elements':
                return await getUngroupRequests(action);
            case 'insert-image':
                return getInsertImageRequests(action);
            case 'remove-image':
                return getRemoveImageRequests(action);
            case 'write-code':
                return await getWriteCodeRequests(action);
            default:
                assertNever(action);
        }
    }

    async groupRequestByFile(requests: CodeDiffRequest[]): Promise<FileToRequests> {
        const requestByFile: FileToRequests = new Map();

        for (const request of requests) {
            const branchData = this.editorEngine.branches.getBranchDataById(request.branchId);
            const codeEditor = branchData?.codeEditor || this.editorEngine.fileSystem;

            const metadata = await codeEditor.getJsxElementMetadata(request.oid);
            if (!metadata) {
                throw new Error(`Metadata not found for oid: ${request.oid}`);
            }
            const fileContent = await codeEditor.readFile(metadata.path);
            if (fileContent instanceof Uint8Array) {
                throw new Error(`File is binary: ${metadata.path}`);
            }
            const path = metadata.path;

            let groupedRequest = requestByFile.get(path);
            if (!groupedRequest) {
                groupedRequest = { oidToRequest: new Map(), content: fileContent };
            }
            groupedRequest.oidToRequest.set(request.oid, request);
            requestByFile.set(path, groupedRequest);
        }
        return requestByFile;
    }

    clear() { }
}
