import { describe, expect, it } from 'bun:test';
import { getAstFromContent } from '@onlook/parser';
import { FILE_TEMPLATES } from '../../src/app/project/[id]/_components/left-panel/code-panel/code-tab/shared/file-templates';

describe('new-file templates', () => {
    for (const ext of ['.tsx', '.ts', '.js'] as const) {
        it(`${ext} template parses`, () => {
            const content = FILE_TEMPLATES[ext](`my-file${ext}`);
            expect(getAstFromContent(content)).not.toBeNull();
            expect(content).not.toContain('defaultfunction');
        });
    }
});
