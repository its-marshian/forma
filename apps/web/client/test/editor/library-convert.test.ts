import { describe, expect, it } from 'bun:test';
import { bodyToTree, decodeEntities, pageTitle, parseHtml, usesScript } from '../../scripts/library/html-to-tree';
import { toHtml, toJsx } from '../../src/utils/library/serialize';

const page = (body: string) => `<!doctype html><html><head><title>Big title - Header - HyperUI</title><script src="/x.js" defer></script></head><body>${body}</body></html>`;

describe('library html to tree', () => {
    it('converts attributes to JSX names and drops the rest', () => {
        const tree = bodyToTree(page('<label for="a" class="block  p-2"><svg viewBox="0 0 1 1" stroke-width="2" fill="none"><path stroke-linecap="round" d="M0 0"/></svg><input id="a" type="checkbox" checked data-x="1" style="color:red"></label>'));
        expect(tree?.tag).toBe('label');
        expect(tree?.className).toBe('block p-2');
        expect(tree?.attrs).toEqual({ htmlFor: 'a' });
        const [svg, input] = tree!.children!;
        expect(svg!.attrs).toEqual({ viewBox: '0 0 1 1', strokeWidth: '2', fill: 'none' });
        expect(svg!.children![0]!.attrs).toEqual({ strokeLinecap: 'round', d: 'M0 0' });
        expect(input!.attrs).toEqual({ id: 'a', type: 'checkbox', defaultChecked: 'true' });
    });

    it('keeps text, wraps text beside elements in a span, drops scripts and comments', () => {
        const tree = bodyToTree(page('<a href="#"> Hello <b>there</b> friend </a><!-- note --><script>alert(1)</script>'));
        // The comment and the top-level script are gone, so the link is the whole piece.
        expect(tree).toEqual({
            tag: 'a',
            attrs: { href: '#' },
            children: [{ tag: 'span', text: 'Hello' }, { tag: 'b', text: 'there' }, { tag: 'span', text: 'friend' }],
        });
    });

    it('wraps several top-level elements in a div, and one stays itself', () => {
        const many = bodyToTree(page('<header>a</header><main>b</main>'));
        expect(many?.tag).toBe('div');
        expect(many?.children?.map((child) => child.tag)).toEqual(['header', 'main']);
        expect(bodyToTree(page('<header>a</header>'))?.tag).toBe('header');
        expect(bodyToTree(page('   '))).toBeNull();
    });

    it('handles mixed text and elements', () => {
        const tree = bodyToTree(page('<p>Hello <strong>big</strong> world</p>'));
        expect(tree?.children).toEqual([{ tag: 'span', text: 'Hello' }, { tag: 'strong', text: 'big' }, { tag: 'span', text: 'world' }]);
    });

    it('reads titles and script use, and decodes entities', () => {
        expect(pageTitle(page('<p></p>'))).toBe('Big title - Header - HyperUI');
        expect(usesScript(page('<p>x</p>'))).toBe(false);
        expect(usesScript(page('<p>x</p><script>go()</script>'))).toBe(true);
        expect(decodeEntities('Tom &amp; Jerry &#169; &#x2713; &unknown;')).toBe('Tom & Jerry © ✓ &unknown;');
        expect(parseHtml('<br><img src="a.png"><p>x</p>').children).toHaveLength(3);
    });

    it('serializes back to HTML and JSX', () => {
        const tree = bodyToTree(page('<button class="px-4" type="button" disabled>Save &amp; close</button><img class="h-8" src="a.png" alt="">'))!;
        expect(toHtml(tree.children![0]!)).toBe('<button class="px-4" type="button" disabled>Save &amp; close</button>');
        expect(toJsx(tree.children![0]!)).toBe('<button className="px-4" type="button" disabled>{"Save & close"}</button>');
        expect(toJsx(tree.children![1]!)).toBe('<img className="h-8" src="a.png" alt="" />');
    });
});

describe('Flowbite examples', () => {
    it('finds the examples with their names, and translates its theme to plain Tailwind', async () => {
        const { examples, flowbiteColours, translateClass } = await import('../../scripts/library/flowbite');
        const found = examples('## Hero\n{{< example class="flex" agentic_label="Default hero" >}}\n<p>a</p>\n{{< /example >}}\n## Second\n{{< example id="x" >}}\n<p>b</p>\n{{< /example >}}');
        expect(found.map((example) => [example.label, example.wrapperClass])).toEqual([
            ['Default hero', 'flex'],
            ['Second', ''],
        ]);

        const colours = flowbiteColours('@theme { --color-heading: var(--color-gray-900); --color-brand: var(--color-blue-700); --color-neutral-primary: var(--color-white); }\n.dark { --color-heading: var(--color-white); }');
        expect(translateClass('text-heading', colours)).toBe('text-gray-900');
        expect(translateClass('hover:bg-brand/90', colours)).toBe('hover:bg-blue-700/90');
        expect(translateClass('bg-neutral-primary', colours)).toBe('bg-white');
        expect(translateClass('rounded-base', colours)).toBe('rounded-xl');
        expect(translateClass('rounded-s-base', colours)).toBe('rounded-s-xl');
        expect(translateClass('rounded-full', colours)).toBe('rounded-full');
        expect(translateClass('rounded', colours)).toBe('rounded-lg');
        expect(translateClass('dark:text-heading', colours)).toBeNull();
        expect(translateClass('flex', colours)).toBe('flex');
    });
});
