/**
 * Pushing a branch's sandbox repo to GitHub and pulling from it. The server hands out a token
 * that can only reach one repository for an hour; these helpers build the git commands that use
 * it (passed as an HTTP header, so it is never saved in the repo's config) and read their output.
 */

/** GitHub owner and repository names: letters, digits, `-`, `_` and `.` only. */
const NAME = /^[A-Za-z0-9_.-]{1,100}$/;

export interface GitHubRepoRef {
    owner: string;
    repo: string;
}

export function isValidRepoName(name: string): boolean {
    return NAME.test(name) && name !== '.' && name !== '..';
}

/**
 * Branch names safe to pass to git and a shell: letters, digits and `-_./`, no leading `-` or
 * `/`, no `..`, no trailing `/` or `.lock`.
 */
export function isValidBranchName(name: string): boolean {
    return (
        /^[A-Za-z0-9_][A-Za-z0-9_./-]{0,199}$/.test(name) &&
        !name.includes('..') &&
        !name.includes('//') &&
        !name.endsWith('/') &&
        !name.endsWith('.lock')
    );
}

export function repoWebUrl({ owner, repo }: GitHubRepoRef): string {
    return `https://github.com/${owner}/${repo}`;
}

/** Reads `https://github.com/<owner>/<repo>` (with or without `.git`), as stored on a branch. */
export function parseRepoUrl(url: string): GitHubRepoRef | null {
    const match = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url.trim());
    if (!match) return null;
    const [, owner, repo] = match;
    if (!owner || !repo || !isValidRepoName(owner) || !isValidRepoName(repo)) return null;
    return { owner, repo };
}

/** GitHub's "compare" page, where a pushed side branch can become a pull request. */
export function compareUrl(ref: GitHubRepoRef, base: string, head: string): string {
    return `${repoWebUrl(ref)}/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`;
}

/** A side branch name for a push GitHub refused, e.g. `lathe-2026-12-11-1405`. */
export function sideBranchName(now: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `lathe-${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}`;
}

const EXIT_MARKER = '__LATHE_EXIT__=';

/** git with the token as a GitHub-only auth header, so it isn't stored in `.git/config`. */
function gitWithToken(token: string): string {
    if (!/^[A-Za-z0-9_.-]+$/.test(token)) {
        throw new Error('Unexpected GitHub token format');
    }
    const basic = btoa(`x-access-token:${token}`);
    return `git -c credential.helper= -c 'http.https://github.com/.extraheader=AUTHORIZATION: basic ${basic}'`;
}

function checked(ref: GitHubRepoRef, branch: string): string {
    if (!isValidRepoName(ref.owner) || !isValidRepoName(ref.repo)) {
        throw new Error('Invalid repository name');
    }
    if (!isValidBranchName(branch)) {
        throw new Error('Invalid branch name');
    }
    return `${repoWebUrl(ref)}.git`;
}

/** Push the current commit to `branch` on GitHub. Never forces. */
export function buildPushCommand(ref: GitHubRepoRef, branch: string, token: string): string {
    const url = checked(ref, branch);
    return `${gitWithToken(token)} push ${url} HEAD:refs/heads/${branch} 2>&1; echo "${EXIT_MARKER}$?"`;
}

/** Fetch `branch` from GitHub and move to it only if that adds commits on top (no merge). */
export function buildPullCommand(ref: GitHubRepoRef, branch: string, token: string): string {
    const url = checked(ref, branch);
    return `${gitWithToken(token)} fetch ${url} refs/heads/${branch} 2>&1 && git merge --ff-only FETCH_HEAD 2>&1; echo "${EXIT_MARKER}$?"`;
}

export type GitRemoteOutcome =
    | { kind: 'ok'; output: string }
    /** GitHub has commits this branch doesn't (push), or both sides changed (pull). */
    | { kind: 'diverged'; output: string }
    | { kind: 'auth'; output: string }
    /** The branch doesn't exist on GitHub yet (pull). */
    | { kind: 'missing'; output: string }
    | { kind: 'error'; output: string };

/** Reads the output of a command built above. `token` is removed from what is returned. */
export function parseRemoteResult(rawOutput: string, token: string): GitRemoteOutcome {
    const output = redact(rawOutput, token);
    const markerAt = output.lastIndexOf(EXIT_MARKER);
    const exitCode = markerAt === -1 ? null : Number.parseInt(output.slice(markerAt + EXIT_MARKER.length), 10);
    const text = (markerAt === -1 ? output : output.slice(0, markerAt)).trim();

    if (exitCode === 0) return { kind: 'ok', output: text };
    if (/\[rejected\]|non-fast-forward|fetch first|Not possible to fast-forward|diverging branches/i.test(text)) {
        return { kind: 'diverged', output: text };
    }
    if (/couldn't find remote ref/i.test(text)) return { kind: 'missing', output: text };
    if (/Authentication failed|returned error: 40[134]|Permission to .* denied|Repository not found/i.test(text)) {
        return { kind: 'auth', output: text };
    }
    return { kind: 'error', output: text };
}

function redact(text: string, token: string): string {
    if (!token) return text;
    return text.split(token).join('***').split(btoa(`x-access-token:${token}`)).join('***');
}
