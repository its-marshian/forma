import type { Action } from '@onlook/models/actions';
import { jsonClone } from '@onlook/utility';
import { makeAutoObservable } from 'mobx';
import type { WrittenFile } from '../code';
import type { EditorEngine } from '../engine';
import { isRepeatedStyleChange, transformRedoAction, undoAction, updateTransactionActions } from './helpers';

enum TransactionType {
    IN_TRANSACTION = 'in-transaction',
    NOT_IN_TRANSACTION = 'not-in-transaction',
}

interface InTransaction {
    type: TransactionType.IN_TRANSACTION;
    actions: Action[];
}

interface NotInTransaction {
    type: TransactionType.NOT_IN_TRANSACTION;
}

type TransactionState = InTransaction | NotInTransaction;

/** What to apply for an undo or redo; `files` (when known) restore the code exactly. */
export interface HistoryStep {
    action: Action;
    files: WrittenFile[] | null;
}

export class HistoryManager {
    /**
     * The files each action changed, so undo can put them back as they were. Keyed by the object
     * the stack holds: MobX wraps whatever is pushed onto an observable array in a new proxy.
     */
    private files = new WeakMap<Action, WrittenFile[]>();

    constructor(
        private editorEngine: EditorEngine,
        private undoStack: Action[] = [],
        private redoStack: Action[] = [],
        private inTransaction: TransactionState = { type: TransactionType.NOT_IN_TRANSACTION },
    ) {
        makeAutoObservable<HistoryManager, 'files'>(this, { files: false });
    }

    private get lastUndo(): Action | undefined {
        return this.undoStack[this.undoStack.length - 1];
    }

    get canUndo() {
        return this.undoStack.length > 0;
    }

    get canRedo() {
        return this.redoStack.length > 0;
    }

    get isInTransaction() {
        return this.inTransaction.type === TransactionType.IN_TRANSACTION;
    }

    get length() {
        return this.undoStack.length;
    }

    startTransaction = () => {
        this.inTransaction = { type: TransactionType.IN_TRANSACTION, actions: [] };
    };

    commitTransaction = async () => {
        if (
            this.inTransaction.type === TransactionType.NOT_IN_TRANSACTION ||
            this.inTransaction.actions.length === 0
        ) {
            this.inTransaction = { type: TransactionType.NOT_IN_TRANSACTION };
            return;
        }

        const actionsToCommit = this.inTransaction.actions;
        this.inTransaction = { type: TransactionType.NOT_IN_TRANSACTION };
        for (const action of actionsToCommit) {
            await this.push(action);
        }
    };

    push = async (action: Action) => {
        if (this.inTransaction.type === TransactionType.IN_TRANSACTION) {
            this.inTransaction.actions = updateTransactionActions(
                this.inTransaction.actions,
                action,
            );
            return;
        }

        // The same change committed twice (Enter, then blur) is one edit.
        if (isRepeatedStyleChange(this.lastUndo, action)) {
            return;
        }

        if (this.redoStack.length > 0) {
            this.redoStack = [];
        }

        this.undoStack.push(action);
        const stored = this.lastUndo;
        const written = await this.editorEngine.code.write(action);
        if (stored && written.length > 0) this.files.set(stored, written);

        switch (action.type) {
            case 'update-style':
                this.editorEngine.posthog.capture('style_action', {
                    style: jsonClone(
                        action.targets.length > 0 ? action.targets[0]?.change.updated : {},
                    ),
                });
                break;
            case 'insert-element':
                this.editorEngine.posthog.capture('insert_action');
                break;
            case 'move-element':
                this.editorEngine.posthog.capture('move_action');
                break;
            case 'remove-element':
                this.editorEngine.posthog.capture('remove_action');
                break;
            case 'edit-text':
                this.editorEngine.posthog.capture('edit_text_action');
        }
    };

    undo = (): HistoryStep | null => {
        if (this.inTransaction.type === TransactionType.IN_TRANSACTION) {
            this.commitTransaction();
        }

        const top = this.undoStack.pop();
        if (top == null) {
            return null;
        }
        const action = undoAction(top);

        this.redoStack.push(top);

        return { action, files: this.files.get(top) ?? null };
    };

    redo = (): HistoryStep | null => {
        if (this.inTransaction.type === TransactionType.IN_TRANSACTION) {
            this.commitTransaction();
        }

        const top = this.redoStack.pop();
        if (top == null) {
            return null;
        }

        const action = transformRedoAction(top);
        const files = this.files.get(top) ?? null;
        this.undoStack.push(action);
        const stored = this.lastUndo;
        if (files && stored) this.files.set(stored, files);
        return { action, files };
    };

    clear = () => {
        this.undoStack = [];
        this.redoStack = [];
    };
}
