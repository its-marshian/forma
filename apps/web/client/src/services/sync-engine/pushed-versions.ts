/** How many unconfirmed pushes per file to recognise as echoes. */
const MAX_PUSHED = 20;

/** Local watcher paths may start with '/', sandbox event paths don't: one key for both. */
const keyOf = (path: string) => path.replace(/^\/+/, '');

/**
 * The versions (content hashes) of each file this client pushed to the sandbox that the sandbox
 * hasn't yet reported back as its latest. The sandbox reports every write as a change, so after
 * two quick edits the echo of the first push arrives once the second is already written locally;
 * pulling it would put the older version back over the newer edit. Such echoes are skipped.
 */
export class PushedVersions {
    private pushed = new Map<string, string[]>();

    /** Record a version pushed to the sandbox. */
    add(path: string, hash: string): void {
        const key = keyOf(path);
        this.pushed.set(key, [...(this.pushed.get(key) ?? []), hash].slice(-MAX_PUSHED));
    }

    /**
     * Whether a sandbox change to `path` with content `hash` is an echo of an earlier push of ours,
     * given `latest`, the hash of what is local now. Reporting the latest version means every
     * earlier push has landed, so they are forgotten.
     */
    isStaleEcho(path: string, hash: string, latest: string | undefined): boolean {
        const key = keyOf(path);
        if (hash === latest) {
            this.pushed.delete(key);
            return false;
        }
        return this.pushed.get(key)?.includes(hash) ?? false;
    }

    clear(): void {
        this.pushed.clear();
    }
}
