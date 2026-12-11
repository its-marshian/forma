/**
 * Ready-made page sections for the Library panel. Each is a small element tree with Tailwind
 * classes: dropped on a screen it is inserted (and written to code) as-is; clicked, the AI is asked
 * to build one that matches the app's own style.
 *
 * The placeholder copy inside sections is page content for the user's app, not editor UI text.
 */
export interface SectionNode {
    tag: string;
    className?: string;
    text?: string;
    attrs?: Record<string, string>;
    children?: SectionNode[];
}

export type SectionId =
    | 'navbar'
    | 'hero'
    | 'features'
    | 'pricing'
    | 'testimonials'
    | 'faq'
    | 'cta'
    | 'contact'
    | 'footer';

/** Stands in for the project's form address until the section is dropped (see `withFormEndpoint`). */
export const FORM_ENDPOINT_PLACEHOLDER = '{{lathe-form-endpoint}}';

const h = (
    tag: string,
    className: string,
    content?: string | SectionNode[],
    attrs?: Record<string, string>,
): SectionNode => ({
    tag,
    className,
    attrs,
    ...(typeof content === 'string' ? { text: content } : { children: content }),
});

const button = (label: string, primary = true) =>
    h(
        'a',
        primary
            ? 'inline-flex items-center rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700'
            : 'inline-flex items-center rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100',
        label,
        { href: '#' },
    );

const sectionShell = (children: SectionNode[], extra = '') =>
    h('section', `w-full px-6 py-20 ${extra}`.trim(), [h('div', 'mx-auto max-w-6xl', children)]);

const heading = (eyebrow: string, title: string, body: string) =>
    h('div', 'mx-auto mb-12 max-w-2xl text-center', [
        h('p', 'mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500', eyebrow),
        h('h2', 'text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl', title),
        h('p', 'mt-4 text-lg text-zinc-600', body),
    ]);

export const SECTIONS: Record<SectionId, SectionNode> = {
    navbar: h('header', 'w-full border-b border-zinc-200 bg-white px-6', [
        h('nav', 'mx-auto flex h-16 max-w-6xl items-center justify-between', [
            h('a', 'text-lg font-bold text-zinc-900', 'Brand', { href: '/' }),
            h('div', 'hidden items-center gap-8 text-sm text-zinc-600 md:flex', [
                h('a', 'hover:text-zinc-900', 'Product', { href: '#' }),
                h('a', 'hover:text-zinc-900', 'Pricing', { href: '#' }),
                h('a', 'hover:text-zinc-900', 'About', { href: '#' }),
            ]),
            button('Get started'),
        ]),
    ]),

    hero: sectionShell(
        [
            h('div', 'mx-auto max-w-3xl text-center', [
                h('h1', 'text-4xl font-bold tracking-tight text-zinc-900 sm:text-6xl', 'Build something people love'),
                h(
                    'p',
                    'mt-6 text-lg leading-8 text-zinc-600',
                    'A short, clear sentence about what you offer and who it is for.',
                ),
                h('div', 'mt-10 flex items-center justify-center gap-4', [
                    button('Get started'),
                    button('Learn more', false),
                ]),
            ]),
        ],
        'bg-white py-28',
    ),

    features: sectionShell(
        [
            heading('Features', 'Everything you need', 'Three reasons people choose you.'),
            h(
                'div',
                'grid gap-8 md:grid-cols-3',
                ['Fast', 'Reliable', 'Simple'].map((title) =>
                    h('div', 'rounded-2xl border border-zinc-200 p-6', [
                        h('div', 'mb-4 h-10 w-10 rounded-lg bg-zinc-900'),
                        h('h3', 'text-lg font-semibold text-zinc-900', title),
                        h('p', 'mt-2 text-zinc-600', 'Describe this benefit in one or two sentences.'),
                    ]),
                ),
            ),
        ],
        'bg-white',
    ),

    pricing: sectionShell(
        [
            heading('Pricing', 'Simple, transparent pricing', 'Pick the plan that fits.'),
            h(
                'div',
                'grid gap-8 md:grid-cols-3',
                [
                    ['Starter', '$0'],
                    ['Pro', '$19'],
                    ['Team', '$49'],
                ].map(([name, price]) =>
                    h('div', 'flex flex-col rounded-2xl border border-zinc-200 bg-white p-8', [
                        h('h3', 'text-lg font-semibold text-zinc-900', name ?? ''),
                        h('p', 'mt-4 text-4xl font-bold text-zinc-900', `${price}/mo`),
                        h('ul', 'mt-6 flex-1 space-y-2 text-zinc-600', [
                            h('li', '', 'Everything you need to start'),
                            h('li', '', 'Unlimited projects'),
                            h('li', '', 'Email support'),
                        ]),
                        h('div', 'mt-8', [button('Choose plan')]),
                    ]),
                ),
            ),
        ],
        'bg-zinc-50',
    ),

    testimonials: sectionShell(
        [
            heading('Testimonials', 'Loved by our customers', 'What people say about working with us.'),
            h(
                'div',
                'grid gap-8 md:grid-cols-3',
                ['Alex Morgan', 'Sam Lee', 'Jordan Diaz'].map((name) =>
                    h('figure', 'rounded-2xl border border-zinc-200 bg-white p-6', [
                        h('blockquote', 'text-zinc-700', '“A short quote about the great experience they had.”'),
                        h('figcaption', 'mt-4 text-sm font-semibold text-zinc-900', name),
                    ]),
                ),
            ),
        ],
        'bg-white',
    ),

    faq: sectionShell(
        [
            heading('FAQ', 'Frequently asked questions', 'Answers to the questions we hear most.'),
            h(
                'div',
                'mx-auto max-w-3xl divide-y divide-zinc-200',
                ['How does it work?', 'Can I cancel anytime?', 'Do you offer support?'].map((q) =>
                    h('details', 'py-4', [
                        h('summary', 'cursor-pointer font-medium text-zinc-900', q),
                        h('p', 'mt-2 text-zinc-600', 'A short, helpful answer to this question.'),
                    ]),
                ),
            ),
        ],
        'bg-white',
    ),

    cta: sectionShell(
        [
            h('div', 'rounded-3xl bg-zinc-900 px-8 py-16 text-center', [
                h('h2', 'text-3xl font-bold text-white', 'Ready to get started?'),
                h('p', 'mx-auto mt-4 max-w-xl text-zinc-300', 'Join thousands of happy customers today.'),
                h('div', 'mt-8', [
                    h(
                        'a',
                        'inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-zinc-900 hover:bg-zinc-100',
                        'Start for free',
                        { href: '#' },
                    ),
                ]),
            ]),
        ],
        'bg-white',
    ),

    contact: sectionShell(
        [
            heading('Contact', 'Get in touch', 'We usually reply within a day.'),
            // Posts to the project's form address (filled in on drop), which emails the owner.
            h('form', 'mx-auto grid max-w-xl gap-4', [
                h('input', 'rounded-lg border border-zinc-300 px-4 py-3', undefined, {
                    placeholder: 'Name',
                    name: 'name',
                    required: '',
                }),
                h('input', 'rounded-lg border border-zinc-300 px-4 py-3', undefined, {
                    placeholder: 'Email',
                    type: 'email',
                    name: 'email',
                    required: '',
                }),
                h('textarea', 'min-h-32 rounded-lg border border-zinc-300 px-4 py-3', undefined, {
                    placeholder: 'Message',
                    name: 'message',
                    required: '',
                }),
                // Bot trap: people never see or fill it in.
                h('input', 'hidden', undefined, {
                    type: 'text',
                    name: '_gotcha',
                    tabIndex: '-1',
                    autoComplete: 'off',
                    'aria-hidden': 'true',
                }),
                h(
                    'button',
                    'rounded-full bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-700',
                    'Send message',
                    { type: 'submit' },
                ),
            ], { method: 'POST', action: FORM_ENDPOINT_PLACEHOLDER }),
        ],
        'bg-white',
    ),

    footer: h('footer', 'w-full border-t border-zinc-200 bg-white px-6 py-12', [
        h('div', 'mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row', [
            h('p', 'text-sm text-zinc-500', '© 2026 Brand. All rights reserved.'),
            h('div', 'flex gap-6 text-sm text-zinc-500', [
                h('a', 'hover:text-zinc-900', 'Privacy', { href: '#' }),
                h('a', 'hover:text-zinc-900', 'Terms', { href: '#' }),
                h('a', 'hover:text-zinc-900', 'Contact', { href: '#' }),
            ]),
        ]),
    ]),
};

export const SECTION_IDS = Object.keys(SECTIONS) as SectionId[];

export const LIBRARY_DRAG_TYPE = 'application/x-lathe-section';
/** Drag type of a catalog piece (HyperUI and others): its value is the piece's id. */
export const LIBRARY_BLOCK_DRAG_TYPE = 'application/x-lathe-library-block';

/**
 * Sections are written in neutral zinc so they look right on any site. When the site has a brand
 * kit (plan 2B item 4), their colours, corners and fonts are swapped for the kit's tokens so a
 * dropped section matches the site and follows later brand changes.
 */
const BRAND_CLASS_MAP: Record<string, string> = {
    'bg-white': 'bg-surface',
    'bg-zinc-50': 'bg-ink/5',
    'bg-zinc-900': 'bg-brand',
    'hover:bg-zinc-700': 'hover:bg-brand/90',
    'hover:bg-zinc-100': 'hover:bg-ink/5',
    'text-white': 'text-brand-foreground',
    'text-zinc-300': 'text-brand-foreground/80',
    'text-zinc-900': 'text-ink',
    'hover:text-zinc-900': 'hover:text-ink',
    'text-zinc-700': 'text-ink/80',
    'text-zinc-600': 'text-muted',
    'text-zinc-500': 'text-muted',
    'border-zinc-200': 'border-ink/10',
    'border-zinc-300': 'border-ink/20',
    'divide-zinc-200': 'divide-ink/10',
    'rounded-full': 'rounded-brand',
    'rounded-lg': 'rounded-brand',
    'rounded-2xl': 'rounded-brand',
    'rounded-3xl': 'rounded-brand',
};

/** Inside a brand-coloured box, a white button keeps the surface/ink pair instead. */
const ON_BRAND_CLASS_MAP: Record<string, string> = {
    'bg-white': 'bg-surface',
    'text-zinc-900': 'text-ink',
    'hover:bg-zinc-100': 'hover:bg-surface/90',
};

export function withBrandTokens(node: SectionNode, onBrand = false): SectionNode {
    const classes = node.className?.split(/\s+/).filter(Boolean) ?? [];
    const map = onBrand ? { ...BRAND_CLASS_MAP, ...ON_BRAND_CLASS_MAP } : BRAND_CLASS_MAP;
    const mapped = classes.map((c) => map[c] ?? c);
    const isOnBrand = onBrand || classes.includes('bg-zinc-900');
    return {
        ...node,
        className: mapped.join(' '),
        children: node.children?.map((child) => withBrandTokens(child, isOnBrand)),
    };
}

/** Points the section's forms at the project's form address, which emails the site owner. */
export function withFormEndpoint(node: SectionNode, endpoint: string): SectionNode {
    const attrs = node.attrs
        ? Object.fromEntries(
              Object.entries(node.attrs).map(([key, value]) => [key, value === FORM_ENDPOINT_PLACEHOLDER ? endpoint : value]),
          )
        : undefined;
    return { ...node, attrs, children: node.children?.map((child) => withFormEndpoint(child, endpoint)) };
}
