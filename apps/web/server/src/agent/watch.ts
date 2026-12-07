import { existsSync, watch, type FSWatcher } from 'node:fs';
import path from 'node:path';
import { toWorkspacePath } from './paths';

export interface WatchEvent {
    type: 'add' | 'change' | 'remove';
    paths: string[];
}

const DEFAULT_EXCLUDES = ['node_modules', '.git', '.next', 'dist', '.turbo', '.expo'];
const BATCH_MS = 50;

function isExcluded(relativePath: string, excludes: string[]): boolean {
    const segments = relativePath.split('/');
    return excludes.some((pattern) => {
        const clean = pattern.replace(/\/\*\*$/, '').replace(/^\*\*\//, '').replace(/^\.\//, '');
        return segments.includes(clean) || relativePath === clean || relativePath.startsWith(`${clean}/`);
    });
}

/**
 * Watch a directory and yield batched events (workspace-relative paths) until `signal` aborts.
 * fs.watch reports creations and deletions as "rename", so we check existence to tell them apart.
 */
export async function* watchDirectory(
    workspaceDir: string,
    absoluteDir: string,
    options: { recursive?: boolean; excludes?: string[] },
    signal?: AbortSignal,
): AsyncGenerator<WatchEvent> {
    const excludes = [...DEFAULT_EXCLUDES, ...(options.excludes ?? [])];
    const pending = new Map<string, WatchEvent['type']>();
    const ready: WatchEvent[] = [];
    let wake: (() => void) | null = null;
    let flushTimer: ReturnType<typeof setTimeout> | null = null;

    const flush = () => {
        flushTimer = null;
        const grouped = new Map<WatchEvent['type'], string[]>();
        for (const [file, type] of pending) {
            grouped.set(type, [...(grouped.get(type) ?? []), file]);
        }
        pending.clear();
        for (const [type, paths] of grouped) {
            ready.push({ type, paths });
        }
        wake?.();
    };

    let watcher: FSWatcher | null = null;
    const known = new Set<string>();
    watcher = watch(absoluteDir, { recursive: options.recursive ?? true }, (eventType, filename) => {
        if (!filename) {
            return;
        }
        const absolute = path.join(absoluteDir, filename.toString());
        const relative = toWorkspacePath(workspaceDir, absolute);
        if (isExcluded(relative, excludes)) {
            return;
        }
        let type: WatchEvent['type'];
        if (eventType === 'change') {
            type = 'change';
        } else if (existsSync(absolute)) {
            type = known.has(relative) ? 'change' : 'add';
        } else {
            type = 'remove';
        }
        if (type === 'remove') {
            known.delete(relative);
        } else {
            known.add(relative);
        }
        pending.set(relative, type);
        flushTimer ??= setTimeout(flush, BATCH_MS);
    });

    const onAbort = () => wake?.();
    signal?.addEventListener('abort', onAbort);
    try {
        while (!signal?.aborted) {
            if (ready.length === 0) {
                await new Promise<void>((resolve) => (wake = resolve));
                wake = null;
                continue;
            }
            yield ready.shift()!;
        }
    } finally {
        signal?.removeEventListener('abort', onAbort);
        if (flushTimer) {
            clearTimeout(flushTimer);
        }
        watcher.close();
    }
}
