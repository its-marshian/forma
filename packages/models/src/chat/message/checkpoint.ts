export enum MessageCheckpointType {
    /** The code after the AI finished answering the message. */
    GIT = 'git',
    /** The code just before the message was sent, so the AI's change can be undone. */
    GIT_BEFORE = 'git-before',
}

interface BaseMessageCheckpoint {
    type: MessageCheckpointType;
    createdAt: Date;
}

export interface GitMessageCheckpoint extends BaseMessageCheckpoint {
    type: MessageCheckpointType.GIT | MessageCheckpointType.GIT_BEFORE;
    oid: string;
    branchId?: string; // Optional for backwards compatibility with old checkpoints
}

export type MessageCheckpoints = GitMessageCheckpoint;
