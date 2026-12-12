import { describe, expect, it } from 'bun:test';
import { NATIVE_HTML_CHECK_COMMAND, nativeHtmlError, TYPECHECK_COMMAND } from '../../src/tools/classes/typecheck-commands';

describe('typecheck commands', () => {
    it('prefers the project TypeScript and falls back to bunx, then npx', () => {
        expect(TYPECHECK_COMMAND.indexOf('node_modules/.bin/tsc')).toBeLessThan(TYPECHECK_COMMAND.indexOf('bunx'));
        expect(TYPECHECK_COMMAND.indexOf('bunx')).toBeLessThan(TYPECHECK_COMMAND.indexOf('npx'));
    });

    it('never fails just because grep found nothing', () => {
        expect(NATIVE_HTML_CHECK_COMMAND.endsWith('|| true')).toBe(true);
    });
});

describe('nativeHtmlError', () => {
    it('is null for clean code', () => {
        expect(nativeHtmlError('')).toBeNull();
        expect(nativeHtmlError('\n  \n')).toBeNull();
    });

    it('lists the offending lines with the fix', () => {
        const error = nativeHtmlError('src/app/index.tsx:4:    <div className="p-4">\n');
        expect(error).toContain('src/app/index.tsx:4');
        expect(error).toContain('View');
        expect(error).toContain('<Text>');
    });
});
