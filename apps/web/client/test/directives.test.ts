import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const SRC = path.resolve(import.meta.dir, '../src');

function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) return sourceFiles(full);
        return /\.tsx?$/.test(name) ? [full] : [];
    });
}

/**
 * `'use client'` / `'use server'` only count as the first statement of a file. One placed below an
 * import passes the typecheck but breaks the Next.js build ("Ecmascript file had an error").
 */
describe("'use client' and 'use server' directives", () => {
    it('come before any import', () => {
        const misplaced = sourceFiles(SRC).filter((file) => {
            const source = readFileSync(file, 'utf8');
            const match = /^\s*['"]use (client|server)['"];?\s*$/m.exec(source);
            if (!match) return false;
            const before = source
                .slice(0, match.index)
                .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
                .trim();
            return before.length > 0;
        });
        expect(misplaced.map((file) => path.relative(SRC, file))).toEqual([]);
    }, 30000); // reads every source file; slow when the whole suite runs at once
});
