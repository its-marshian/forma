import { describe, expect, it } from 'bun:test';
import {
    alignmentCell,
    alignmentStyles,
    isFlex,
    rotationFromTransform,
} from '../../src/app/project/[id]/_components/right-panel/design-tab/layout-helpers';

describe('rotationFromTransform', () => {
    it('reads the angle from a computed matrix', () => {
        expect(rotationFromTransform('none')).toBe(0);
        expect(rotationFromTransform(undefined)).toBe(0);
        // rotate(30deg)
        expect(rotationFromTransform('matrix(0.866025, 0.5, -0.5, 0.866025, 0, 0)')).toBeCloseTo(30, 1);
        // rotate(-90deg)
        expect(rotationFromTransform('matrix(0, -1, 1, 0, 0, 0)')).toBe(-90);
        // translate only
        expect(rotationFromTransform('matrix(1, 0, 0, 1, 10, 20)')).toBe(0);
        expect(rotationFromTransform('matrix3d(0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)')).toBe(90);
    });
});

describe('alignment grid', () => {
    it('maps a row container: justify is horizontal', () => {
        expect(alignmentCell('row', 'center', 'flex-end')).toEqual({ h: 'center', v: 'end' });
        expect(alignmentCell('row', 'normal', 'normal')).toEqual({ h: 'start', v: 'start' });
        expect(alignmentStyles('row', 'end', 'center')).toEqual({ justifyContent: 'flex-end', alignItems: 'center' });
    });

    it('maps a column container: justify is vertical', () => {
        expect(alignmentCell('column', 'flex-end', 'center')).toEqual({ h: 'center', v: 'end' });
        expect(alignmentStyles('column-reverse', 'end', 'start')).toEqual({ justifyContent: 'flex-start', alignItems: 'flex-end' });
    });

    it('has no cell for distributed spacing', () => {
        expect(alignmentCell('row', 'space-between', 'center')).toBeUndefined();
    });

    it('round-trips every cell', () => {
        for (const dir of ['row', 'column']) {
            for (const h of ['start', 'center', 'end'] as const) {
                for (const v of ['start', 'center', 'end'] as const) {
                    const s = alignmentStyles(dir, h, v);
                    expect(alignmentCell(dir, s.justifyContent, s.alignItems)).toEqual({ h, v });
                }
            }
        }
    });

    it('detects flex containers', () => {
        expect(isFlex('flex')).toBe(true);
        expect(isFlex('inline-flex')).toBe(true);
        expect(isFlex('block')).toBe(false);
    });
});
