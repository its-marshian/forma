import { describe, expect, it } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BASELINE_PATH, countByFile, scanApp, scanFile } from './controls';

/**
 * Icon-only buttons need a name and clickable elements need to work from the keyboard. Files that
 * still have some (mostly the marketing mockups, the canvas and the trees, whose rows the tree
 * library makes keyboard-navigable) are listed in `controls-baseline.json`; counts may only go down.
 * Refresh with `bun test/a11y/controls.ts --baseline`.
 */
describe('accessible controls', () => {
    it('adds no unnamed buttons or click-only elements beyond the baseline', () => {
        const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as Record<string, number>;
        const current = countByFile(scanApp());
        const grown = Object.entries(current)
            .filter(([file, count]) => count > (baseline[file] ?? 0))
            .map(([file, count]) => `${file}: ${count} (baseline ${baseline[file] ?? 0})`);
        expect(grown).toEqual([]);
    }, 60000);

    it('tells named from unnamed controls', () => {
        const dir = mkdtempSync(path.join(tmpdir(), 'a11y-'));
        const file = path.join(dir, 'sample.tsx');
        writeFileSync(
            file,
            `import { Plus } from 'lucide-react';
export const A = () => (
    <>
        <Button size="icon"><Icons.Plus /></Button>
        <Button size="icon"><Plus /></Button>
        <Button size="icon" aria-label={t(transKeys.a11y.newPage)}><Icons.Plus /></Button>
        <Button><Icons.Plus /> New page</Button>
        <Button><Icons.Plus /><span className="sr-only">New page</span></Button>
        <Button>{label}</Button>
        <div onClick={open}>Open</div>
        <div role="button" tabIndex={0} onClick={open}>Open</div>
        <div onClick={(e) => e.stopPropagation()}>wrapper</div>
    </>
);`,
        );
        const kinds = scanFile(file).map((f) => `${f.kind}:${f.line}`);
        expect(kinds).toEqual(['unnamed-button:4', 'unnamed-button:5', 'click-only:10']);
    });
});
