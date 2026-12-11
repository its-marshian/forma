import { beforeEach, describe, expect, it, mock } from 'bun:test';
import type { UpdateStyleAction } from '@onlook/models/actions';
import { StyleChangeType } from '@onlook/models/style';
import type { WrittenFile } from '../../src/components/store/editor/code';
import type { EditorEngine } from '../../src/components/store/editor/engine';
import { HistoryManager } from '../../src/components/store/editor/history';

const style = (oid: string, from: string, to: string): UpdateStyleAction => ({
    type: 'update-style',
    targets: [
        {
            domId: `dom-${oid}`,
            oid,
            frameId: 'frame-1',
            branchId: 'branch-1',
            change: {
                original: { color: { value: from, type: StyleChangeType.Value } },
                updated: { color: { value: to, type: StyleChangeType.Value } },
            },
        },
    ],
});

const colorOf = (action: unknown) =>
    (action as UpdateStyleAction).targets[0]?.change.updated.color?.value;

describe('HistoryManager', () => {
    let written: WrittenFile[];
    let write: ReturnType<typeof mock>;
    let capture: ReturnType<typeof mock>;
    let history: HistoryManager;

    beforeEach(() => {
        written = [];
        write = mock(async () => written);
        capture = mock(() => undefined);
        history = new HistoryManager({ code: { write }, posthog: { capture } } as unknown as EditorEngine);
    });

    it('writes each pushed action to code and records it', async () => {
        await history.push(style('a', 'red', 'blue'));
        expect(write).toHaveBeenCalledTimes(1);
        expect(capture).toHaveBeenCalledWith('style_action', expect.anything());
        expect(history.canUndo).toBe(true);
        expect(history.canRedo).toBe(false);
    });

    it('undo returns the reversed action and enables redo', async () => {
        await history.push(style('a', 'red', 'blue'));
        const step = history.undo();
        expect(colorOf(step?.action)).toBe('red');
        expect(step?.files).toBeNull();
        expect(history.canUndo).toBe(false);
        expect(history.canRedo).toBe(true);

        const again = history.redo();
        expect(colorOf(again?.action)).toBe('blue');
        expect(history.canUndo).toBe(true);
    });

    it('keeps the written files so undo and redo can restore them', async () => {
        written = [{ branchId: null, path: 'app/page.tsx', original: 'old', generated: 'new' }];
        await history.push(style('a', 'red', 'blue'));
        expect(history.undo()?.files).toEqual(written);
        expect(history.redo()?.files).toEqual(written);
        expect(history.undo()?.files).toEqual(written);
    });

    it('drops the redo stack when a new action is pushed', async () => {
        await history.push(style('a', 'red', 'blue'));
        history.undo();
        await history.push(style('b', 'red', 'green'));
        expect(history.canRedo).toBe(false);
        expect(history.redo()).toBeNull();
    });

    it('records a style change committed twice (Enter, then blur) once', async () => {
        await history.push(style('a', 'red', 'blue'));
        await history.push(style('a', 'red', 'blue'));
        expect(history.length).toBe(1);
        expect(write).toHaveBeenCalledTimes(1);

        // A different value, or another element, is a new edit.
        await history.push(style('a', 'blue', 'green'));
        await history.push(style('b', 'red', 'blue'));
        expect(history.length).toBe(3);
    });

    it('returns null when there is nothing to undo', () => {
        expect(history.undo()).toBeNull();
        expect(history.redo()).toBeNull();
    });

    it('merges a transaction into one entry and writes nothing until it is committed', async () => {
        history.startTransaction();
        await history.push(style('a', 'red', 'blue'));
        await history.push(style('a', 'blue', 'green'));
        expect(history.isInTransaction).toBe(true);
        expect(write).not.toHaveBeenCalled();
        expect(history.length).toBe(0);

        await history.commitTransaction();
        expect(history.isInTransaction).toBe(false);
        expect(history.length).toBe(1);
        expect(colorOf(history.undo()?.action)).toBe('red');
    });

    it('commits an empty transaction as nothing', async () => {
        history.startTransaction();
        await history.commitTransaction();
        expect(history.isInTransaction).toBe(false);
        expect(history.canUndo).toBe(false);
    });

    it('clear empties both stacks', async () => {
        await history.push(style('a', 'red', 'blue'));
        await history.push(style('b', 'red', 'blue'));
        history.undo();
        history.clear();
        expect(history.canUndo).toBe(false);
        expect(history.canRedo).toBe(false);
    });
});
