import { describe, expect, it } from 'bun:test';
import {
    buildPullCommand,
    buildPushCommand,
    compareUrl,
    isValidBranchName,
    isValidRepoName,
    parseRemoteResult,
    parseRepoUrl,
    sideBranchName,
} from '../../src/utils/git/github-remote';

const REF = { owner: 'acme', repo: 'site' };
const TOKEN = 'ghs_abc123DEF456';

describe('names', () => {
    it('accepts GitHub-style repository names and rejects shell syntax', () => {
        expect(isValidRepoName('my-site.v2_x')).toBe(true);
        expect(isValidRepoName('..')).toBe(false);
        expect(isValidRepoName('a;rm -rf /')).toBe(false);
        expect(isValidRepoName('a b')).toBe(false);
    });

    it('accepts normal branch names and rejects unsafe ones', () => {
        expect(isValidBranchName('main')).toBe(true);
        expect(isValidBranchName('feature/new-hero')).toBe(true);
        expect(isValidBranchName('-f')).toBe(false);
        expect(isValidBranchName('a..b')).toBe(false);
        expect(isValidBranchName('x$(id)')).toBe(false);
        expect(isValidBranchName('x.lock')).toBe(false);
    });

    it('reads stored repo URLs', () => {
        expect(parseRepoUrl('https://github.com/acme/site')).toEqual(REF);
        expect(parseRepoUrl('https://github.com/acme/site.git')).toEqual(REF);
        expect(parseRepoUrl('https://evil.com/acme/site')).toBeNull();
        expect(parseRepoUrl('https://github.com/acme/site/tree/main')).toBeNull();
    });

    it('names side branches by UTC minute', () => {
        expect(sideBranchName(new Date(Date.UTC(2026, 11, 11, 14, 5)))).toBe('lathe-2026-12-11-1405');
        expect(isValidBranchName(sideBranchName(new Date()))).toBe(true);
    });

    it('links to the compare page', () => {
        expect(compareUrl(REF, 'main', 'lathe-1')).toBe('https://github.com/acme/site/compare/main...lathe-1');
    });
});

describe('commands', () => {
    it('pushes without forcing and without storing the token in the URL', () => {
        const command = buildPushCommand(REF, 'main', TOKEN);
        expect(command).toContain('push https://github.com/acme/site.git HEAD:refs/heads/main');
        expect(command).not.toContain('--force');
        expect(command).not.toContain(`${TOKEN}@`);
        expect(command).toContain('credential.helper=');
    });

    it('pulls only by fast-forward', () => {
        expect(buildPullCommand(REF, 'main', TOKEN)).toContain('git merge --ff-only FETCH_HEAD');
    });

    it('refuses unsafe input', () => {
        expect(() => buildPushCommand(REF, 'main; rm -rf /', TOKEN)).toThrow();
        expect(() => buildPushCommand({ owner: 'a b', repo: 'x' }, 'main', TOKEN)).toThrow();
        expect(() => buildPushCommand(REF, 'main', "x' ; id ; '")).toThrow();
    });
});

describe('parseRemoteResult', () => {
    it('reads success from the exit code', () => {
        expect(parseRemoteResult('To https://github.com/acme/site.git\n   abc..def  HEAD -> main\n__LATHE_EXIT__=0\n', TOKEN).kind).toBe('ok');
    });

    it('recognises a push GitHub refused because it has newer commits', () => {
        const output = ' ! [rejected]        HEAD -> main (fetch first)\nerror: failed to push some refs\n__LATHE_EXIT__=1';
        expect(parseRemoteResult(output, TOKEN).kind).toBe('diverged');
    });

    it('recognises a pull that cannot fast-forward', () => {
        expect(parseRemoteResult('fatal: Not possible to fast-forward, aborting.\n__LATHE_EXIT__=128', TOKEN).kind).toBe('diverged');
    });

    it('recognises a missing branch and refused access', () => {
        expect(parseRemoteResult("fatal: couldn't find remote ref refs/heads/main\n__LATHE_EXIT__=128", TOKEN).kind).toBe('missing');
        expect(parseRemoteResult('remote: Repository not found.\n__LATHE_EXIT__=128', TOKEN).kind).toBe('auth');
    });

    it('never returns the token', () => {
        const basic = btoa(`x-access-token:${TOKEN}`);
        const result = parseRemoteResult(`oops ${TOKEN} and ${basic}\n__LATHE_EXIT__=1`, TOKEN);
        expect(result.output).not.toContain(TOKEN);
        expect(result.output).not.toContain(basic);
        expect(result.kind).toBe('error');
    });
});
