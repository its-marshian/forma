import { describe, expect, it } from 'bun:test';
import { presetKit } from '../../src/utils/brand-kit';
import { brandClasses, brandPreviewCss } from '../../src/utils/library/brand-css';
import { brandify } from '../../src/utils/library/brand-map';

const piece = brandify(
    {
        tag: 'div',
        className: 'rounded-lg border bg-white shadow-sm p-4',
        children: [
            { tag: 'h2', className: 'text-gray-900 sm:text-gray-700', text: 'Hi' },
            { tag: 'a', className: 'rounded-md bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700', text: 'Go' },
        ],
    },
    false,
    true,
);

describe('previews in the site brand', () => {
    it('collects only the brand classes', () => {
        const classes = brandClasses(piece);
        expect(classes).toContain('bg-surface');
        expect(classes).toContain('rounded-button');
        expect(classes).toContain('border-(length:--border-brand)');
        expect(classes).toContain('hover:bg-brand/90');
        expect(classes).not.toContain('p-4');
        expect(classes).not.toContain('px-5');
    });

    it('builds those classes against the kit tokens, variants included', async () => {
        const css = await brandPreviewCss({ ...presetKit('warm'), style: 'bold' }, piece);
        expect(css).toContain('--color-brand: #c2410c');
        expect(css).toContain('.bg-surface');
        expect(css).toContain('.rounded-button');
        expect(css).toContain('.shadow-brand');
        expect(css).toContain('.border-\\(length\\:--border-brand\\)');
        expect(css).toContain('.sm\\:text-ink\\/80');
        expect(css).toContain('.hover\\:bg-brand\\/90');
        expect(css).toContain('font-family: var(--font-body)');
    });
});
