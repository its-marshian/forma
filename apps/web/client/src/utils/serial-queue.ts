/**
 * Runs tasks one at a time, in the order they were added. Each task starts only after the previous
 * one settles (a failure doesn't stop the queue); the caller gets that task's own result or error.
 */
export class SerialQueue {
    private tail: Promise<unknown> = Promise.resolve();

    run<T>(task: () => Promise<T>): Promise<T> {
        const result = this.tail.then(task, task);
        this.tail = result.catch(() => undefined);
        return result;
    }
}
