import path from 'node:path';

function isInside(root: string, candidate: string): boolean {
    const relative = path.relative(root, candidate);
    return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

/**
 * Resolve an editor-supplied path inside the workspace.
 * - An absolute path already inside the workspace is used as is.
 * - Anything else is treated as workspace-relative (`/src/a.ts` and `src/a.ts` are the same file).
 * Throws if the result would escape the workspace (e.g. `../../etc/passwd`).
 */
export function resolveInWorkspace(workspaceDir: string, userPath: string): string {
    const root = path.resolve(workspaceDir);
    const asIs = path.resolve(userPath);
    const resolved =
        path.isAbsolute(userPath) && isInside(root, asIs)
            ? asIs
            : path.resolve(root, userPath.replace(/^[/\\]+/, ''));
    if (!isInside(root, resolved)) {
        throw new Error(`Path is outside the workspace: ${userPath}`);
    }
    return resolved;
}

/** Workspace-relative path with forward slashes, as the editor expects. */
export function toWorkspacePath(workspaceDir: string, absolutePath: string): string {
    return path.relative(path.resolve(workspaceDir), absolutePath).split(path.sep).join('/');
}
