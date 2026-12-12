/**
 * Flowbite (MIT): its examples are HTML inside `{{< example >}}` blocks in the docs' markdown,
 * styled with Flowbite's own theme names (`text-heading`, `bg-neutral-primary`, `rounded-base`).
 * Those are translated to plain Tailwind, so a piece works in any project and the brand mapping
 * treats it like every other piece.
 */
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { compile } from 'tailwindcss';
import type { LibraryEntry, SectionNode } from '../../src/utils/library/types';
import { bodyToTree, usesScript } from './html-to-tree';

/** Docs page to where its pieces go. Pages that only show overlays (modals, tooltips…) are left out. */
const PAGES: Record<string, [group: string, category: string]> = {
    'components/accordion': ['application', 'accordions'],
    'components/alerts': ['application', 'alerts'],
    'components/avatar': ['application', 'avatars'],
    'components/badge': ['application', 'badges'],
    'components/banner': ['marketing', 'banners'],
    'components/bottom-navigation': ['application', 'bottom-navigation'],
    'components/breadcrumb': ['application', 'breadcrumbs'],
    'components/button-group': ['application', 'button-groups'],
    'components/buttons': ['marketing', 'buttons'],
    'components/card': ['marketing', 'cards'],
    'components/carousel': ['marketing', 'carousels'],
    'components/chat-bubble': ['application', 'chat-bubbles'],
    'components/device-mockups': ['marketing', 'device-mockups'],
    'components/dropdowns': ['application', 'dropdown'],
    'components/footer': ['marketing', 'footers'],
    'components/gallery': ['marketing', 'galleries'],
    'components/indicators': ['application', 'indicators'],
    'components/jumbotron': ['marketing', 'heroes'],
    'components/list-group': ['application', 'list-groups'],
    'components/mega-menu': ['marketing', 'mega-menus'],
    'components/navbar': ['marketing', 'headers'],
    'components/pagination': ['application', 'pagination'],
    'components/progress': ['application', 'progress-bars'],
    'components/rating': ['application', 'ratings'],
    'components/sidebar': ['application', 'side-menu'],
    'components/skeleton': ['application', 'loaders'],
    'components/spinner': ['application', 'loaders'],
    'components/stepper': ['application', 'steps'],
    'components/tables': ['application', 'tables'],
    'components/tabs': ['application', 'tabs'],
    'components/timeline': ['application', 'timelines'],
    'components/toast': ['application', 'toasts'],
    'components/video': ['marketing', 'media'],
    'forms/checkbox': ['application', 'checkboxes'],
    'forms/file-input': ['application', 'file-uploaders'],
    'forms/floating-label': ['application', 'inputs'],
    'forms/input-field': ['application', 'inputs'],
    'forms/number-input': ['application', 'inputs'],
    'forms/phone-input': ['application', 'inputs'],
    'forms/radio': ['application', 'radio-groups'],
    'forms/range': ['application', 'inputs'],
    'forms/search-input': ['application', 'inputs'],
    'forms/select': ['application', 'selects'],
    'forms/textarea': ['application', 'inputs'],
    'forms/toggle': ['application', 'toggles'],
};

/** Flowbite's colour names to Tailwind colours, from its default (light) theme. */
export function flowbiteColours(themeCss: string): Map<string, string> {
    const light = themeCss.split(/^\.dark\b/m)[0] ?? themeCss;
    const colours = new Map<string, string>();
    for (const [, name, value] of light.matchAll(/--color-([a-z-]+):\s*var\(--color-([a-z]+(?:-\d+)?)\)/g)) {
        colours.set(name!, value!);
    }
    return colours;
}

const COLOUR_CLASS = /^(bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|fill|stroke|from|via|to|divide|outline|shadow|placeholder|decoration|accent|caret)-([a-z-]+?)(\/\d+)?$/;
const RADIUS_CLASS = /^rounded(-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?(?:-(base|xxs|xs|sm|lg|0))?$/;
const RADIUS: Record<string, string> = { '': 'lg', base: 'xl', xs: 'sm', sm: 'md', lg: '2xl', xxs: '[2px]', '0': 'none' };

/** One class in plain Tailwind, or null to drop it (dark-mode classes: pieces are light). */
export function translateClass(className: string, colours: Map<string, string>): string | null {
    const cut = className.lastIndexOf(':', className.includes('[') ? className.indexOf('[') : undefined);
    const variants = className.slice(0, cut + 1);
    const base = className.slice(cut + 1);
    if (/(^|:)dark:/.test(variants)) return null;

    const radius = RADIUS_CLASS.exec(base);
    if (radius) return `${variants}rounded${radius[1] ?? ''}-${RADIUS[radius[2] ?? '']}`;
    if (base === 'text-2xs') return `${variants}text-[0.625rem]`;
    if (base === 'leading-heading-none') return `${variants}leading-[60px]`;

    const colour = COLOUR_CLASS.exec(base);
    const mapped = colour && colours.get(colour[2]!);
    return mapped ? `${variants}${colour[1]}-${mapped}${colour[3] ?? ''}` : className;
}

const absolute = (value: string) => value.replace(/(["'(]|^)\/(docs|images)\//g, '$1https://flowbite.com/$2/');

function translate(node: SectionNode, colours: Map<string, string>): SectionNode {
    const className = node.className
        ?.split(/\s+/)
        .filter(Boolean)
        .map((name) => translateClass(name, colours))
        .filter((name): name is string => name !== null)
        .map(absolute)
        .join(' ');
    const attrs = node.attrs && Object.fromEntries(Object.entries(node.attrs).map(([key, value]) => [key, absolute(value)]));
    return { ...node, className: className || undefined, attrs, children: node.children?.map((child) => translate(child, colours)) };
}

export interface Example {
    label: string;
    wrapperClass: string;
    html: string;
}

export function examples(markdown: string): Example[] {
    let heading = '';
    const found: Example[] = [];
    const pattern = /^#{2,3}\s+(.+)$|\{\{<\s*example\s([^\n]*?)>\}\}([\s\S]*?)\{\{<\s*\/example\s*>\}\}/gm;
    for (const [, title, attributes, html] of markdown.matchAll(pattern)) {
        if (title) {
            heading = title.trim();
            continue;
        }
        const attribute = (name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attributes!)?.[1] ?? '';
        found.push({ label: attribute('agentic_label') || heading, wrapperClass: attribute('class'), html: html!.trim() });
    }
    return found;
}

const BEHAVIOUR = /\sdata-(accordion|carousel|collapse-toggle|dismiss-target|drawer-|dropdown-toggle|modal-|popover-|tabs-toggle|tooltip-target)/;

/** A piece whose every top-level element is hidden shows nothing until a script opens it. */
const invisible = (node: SectionNode) => node.className?.split(/\s+/).includes('hidden') ?? false;

export interface Piece {
    entry: LibraryEntry;
    tree: SectionNode;
}

export async function flowbitePieces(root: string, label: (category: string) => string): Promise<Piece[]> {
    const colours = flowbiteColours(readFileSync(path.join(root, 'src/themes/default.css'), 'utf8'));
    // Their main colour is blue-700, which the brand mapping reads as a hover shade; 600 is the main one.
    colours.set('brand', 'blue-600');
    const pieces: Piece[] = [];
    const files: string[] = [];
    for await (const file of new Glob('{components,forms}/*.md').scan(path.join(root, 'content'))) files.push(file.replace(/\\/g, '/'));

    const counts = new Map<string, number>();
    for (const file of files.sort()) {
        const page = PAGES[file.replace(/\.md$/, '')];
        if (!page) continue;
        const [group, category] = page;
        for (const example of examples(readFileSync(path.join(root, 'content', file), 'utf8'))) {
            // Scripts that build the piece, or template code, can't be converted.
            if (/<script|\{\{/.test(example.html)) continue;
            let tree = bodyToTree(example.html);
            if (!tree || invisible(tree)) continue;
            // Several things side by side get the docs' own arrangement instead of a bare block.
            if (tree.tag === 'div' && !tree.className) {
                tree = { ...tree, className: `${example.wrapperClass || 'flex flex-wrap items-center gap-3'} p-4` };
            }
            const number = (counts.get(category) ?? 0) + 1;
            counts.set(category, number);
            pieces.push({
                entry: {
                    id: `flowbite/${group}/${category}/${number}`,
                    source: 'flowbite',
                    group,
                    category,
                    categoryLabel: label(category),
                    name: example.label || `${label(category)} ${number}`,
                    tags: [],
                    needsScript: usesScript(example.html) || BEHAVIOUR.test(example.html),
                },
                tree: translate(tree, colours),
            });
        }
    }
    return pieces;
}

/** A stylesheet with exactly the utilities these pieces use, for their previews. */
export async function previewCss(trees: SectionNode[], tailwindRoot: string): Promise<string> {
    const classes = new Set<string>();
    const collect = (node: SectionNode) => {
        for (const name of node.className?.split(/\s+/) ?? []) classes.add(name);
        node.children?.forEach(collect);
    };
    trees.forEach(collect);
    const compiler = await compile('@import "tailwindcss";', {
        base: tailwindRoot,
        loadStylesheet: async () => {
            const file = path.join(tailwindRoot, 'index.css');
            return { path: file, base: tailwindRoot, content: readFileSync(file, 'utf8') };
        },
    });
    return compiler.build([...classes]);
}
