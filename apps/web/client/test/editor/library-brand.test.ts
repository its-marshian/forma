import { describe, expect, it } from 'bun:test';
import { brandClass, brandify } from '../../src/utils/library/brand-map';
import { searchEntries } from '../../src/utils/library/search';
import type { LibraryEntry } from '../../src/utils/library/types';

describe('brand mapping for library pieces', () => {
    it('swaps greys for ink and surface tokens', () => {
        expect(brandClass('bg-white')).toBe('bg-surface');
        expect(brandClass('text-gray-900')).toBe('text-ink');
        expect(brandClass('text-gray-500')).toBe('text-muted');
        expect(brandClass('text-gray-700')).toBe('text-ink/80');
        expect(brandClass('border-gray-200')).toBe('border-ink/10');
        expect(brandClass('bg-gray-50')).toBe('bg-ink/5');
        expect(brandClass('divide-gray-100')).toBe('divide-ink/10');
        expect(brandClass('text-white')).toBe('text-brand-foreground');
    });

    it('swaps the accent colour for the brand colour, keeping variants', () => {
        expect(brandClass('bg-indigo-600')).toBe('bg-brand');
        expect(brandClass('hover:bg-indigo-700')).toBe('hover:bg-brand/90');
        expect(brandClass('text-teal-600')).toBe('text-brand');
        expect(brandClass('focus:ring-blue-500')).toBe('focus:ring-brand');
        expect(brandClass('bg-indigo-50')).toBe('bg-brand/10');
        expect(brandClass('sm:lg:bg-violet-600')).toBe('sm:lg:bg-brand');
        expect(brandClass('bg-gray-900/50')).toBe('bg-brand/50'); // an explicit opacity is kept
    });

    it('keeps red, green, amber and the like (they mean something), and arbitrary values', () => {
        for (const keep of ['bg-red-600', 'text-green-700', 'bg-amber-100', 'text-yellow-600', 'bg-emerald-500', 'w-[calc(100%-2rem)]', 'flex', 'bg-[#fff]']) {
            expect(brandClass(keep)).toBe(keep);
        }
    });

    it('uses the brand corner for cards and buttons, not for small or round things', () => {
        expect(brandClass('rounded-lg')).toBe('rounded-brand');
        expect(brandClass('rounded-t-xl')).toBe('rounded-t-brand');
        expect(brandClass('rounded-full')).toBe('rounded-full');
        expect(brandClass('rounded-sm')).toBe('rounded-sm');
        expect(brandClass('rounded-md')).toBe('rounded-md');
    });

    it('applies to a whole tree and gives headings the brand font', () => {
        const node = brandify({
            tag: 'section',
            className: 'bg-white',
            children: [
                { tag: 'h2', className: 'text-2xl font-bold text-gray-900', text: 'Hi' },
                { tag: 'h3', className: 'font-serif', text: 'Keeps its own family' },
                { tag: 'p', className: 'text-gray-500', text: 'x' },
            ],
        });
        expect(node.className).toBe('bg-surface');
        expect(node.children?.[0]?.className).toBe('text-2xl font-bold text-ink font-heading');
        expect(node.children?.[1]?.className).toBe('font-serif');
        expect(node.children?.[2]?.className).toBe('text-muted');
    });
});

const entry = (category: string, categoryLabel: string, name: string, group = 'marketing'): LibraryEntry => ({
    id: `hyperui/${group}/${category}/${name}`,
    source: 'hyperui',
    group,
    category,
    categoryLabel,
    name,
    tags: [],
    needsScript: false,
});

describe('library search', () => {
    const entries = [
        entry('headers', 'Headers', 'Logo left, links right'),
        entry('pricing', 'Pricing', 'Three plans with a highlighted one'),
        entry('faqs', 'FAQs', 'Accordion with plus icons'),
        entry('feature-grids', 'Feature grids', 'Three columns with icons'),
        entry('tables', 'Tables', 'Sortable orders list', 'application'),
    ];

    it('finds by category, by what it looks like, and by everyday words', () => {
        expect(searchEntries(entries, 'pricing')[0]?.category).toBe('pricing');
        expect(searchEntries(entries, 'navbar')[0]?.category).toBe('headers');
        expect(searchEntries(entries, 'questions')[0]?.category).toBe('faqs');
        expect(searchEntries(entries, 'features')[0]?.category).toBe('feature-grids');
        expect(searchEntries(entries, 'accordion plus')[0]?.category).toBe('faqs');
    });

    it('needs every word to match, and an empty query returns everything in order', () => {
        expect(searchEntries(entries, 'pricing accordion')).toEqual([]);
        expect(searchEntries(entries, '  ')).toEqual(entries);
    });
});

describe('library forms', () => {
    it('points forms that post nowhere at the project form address', async () => {
        const { withFormActions } = await import('../../src/utils/library/forms');
        const node = withFormActions({
            tag: 'div',
            children: [
                { tag: 'form', attrs: { action: '#' }, children: [{ tag: 'input', attrs: { type: 'email' } }] },
                { tag: 'form', attrs: { action: '/already' } },
            ],
        });
        expect(node.children?.[0]?.attrs).toEqual({ action: '{{lathe-form-endpoint}}', method: 'post' });
        expect(node.children?.[1]?.attrs).toEqual({ action: '/already' });
    });
});

describe('site style for library pieces', () => {
    it('uses the style shadows and border width, only when the kit has them', () => {
        expect(brandClass('shadow-sm', false, true)).toBe('shadow-brand');
        expect(brandClass('shadow', false, true)).toBe('shadow-brand');
        expect(brandClass('shadow-lg', false, true)).toBe('shadow-brand-lg');
        expect(brandClass('hover:shadow-xl', false, true)).toBe('hover:shadow-brand-lg');
        expect(brandClass('border', false, true)).toBe('border-(length:--border-brand)');
        expect(brandClass('border-b', false, true)).toBe('border-b-(length:--border-brand)');
        // Not shadow colours, widths or none.
        for (const keep of ['shadow-none', 'border-2', 'border-gray-200x', 'border-dashed']) {
            expect(brandClass(keep, false, true)).toBe(keep);
        }
        // An older kit has no style tokens: leave plain Tailwind in place.
        expect(brandClass('shadow-sm')).toBe('shadow-sm');
        expect(brandClass('border')).toBe('border');
    });

    it('gives buttons the site button shape, but not avatars or cards', () => {
        const piece = {
            tag: 'div',
            className: 'rounded-lg border bg-white shadow-sm',
            children: [
                { tag: 'a', className: 'rounded-md bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700', text: 'Go' },
                { tag: 'button', className: 'rounded-full border border-gray-300 px-4 py-2', text: 'More' },
                { tag: 'button', className: 'rounded-full bg-gray-100 p-2', text: 'x' },
                { tag: 'img', className: 'rounded-full' },
            ],
        };
        const styled = brandify(piece, false, true);
        expect(styled.className).toBe('rounded-brand border-(length:--border-brand) bg-surface shadow-brand');
        expect(styled.children?.[0]?.className).toBe('rounded-button bg-brand px-5 py-2 text-brand-foreground hover:bg-brand/90');
        expect(styled.children?.[1]?.className).toContain('rounded-button');
        expect(styled.children?.[2]?.className).toContain('rounded-full'); // icon button: no side padding
        expect(styled.children?.[3]?.className).toBe('rounded-full');
        // Without style tokens the buttons keep their own corners.
        expect(brandify(piece).children?.[0]?.className).toContain('rounded-md');
    });
});

describe('pieces with a photo behind them', () => {
    it('keep their darkening and white text, and still take the brand colour for buttons', () => {
        const node = brandify({
            tag: 'section',
            className: "bg-[url('https://example.com/a.jpg')] bg-gray-800 bg-blend-multiply",
            children: [
                { tag: 'h1', className: 'text-white', text: 'Hi' },
                { tag: 'a', className: 'bg-blue-600 text-white', text: 'Go' },
            ],
        });
        expect(node.className).toBe("bg-[url('https://example.com/a.jpg')] bg-gray-800 bg-blend-multiply");
        expect(node.children?.[0]?.className).toBe('text-white font-heading');
        expect(node.children?.[1]?.className).toBe('bg-brand text-white');
    });
});
