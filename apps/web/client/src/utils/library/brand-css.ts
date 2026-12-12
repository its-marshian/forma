import { brandBaseCss, brandThemeDeclarations, type BrandKit } from '@/utils/brand-kit';
import { compile } from 'tailwindcss';
import type { SectionNode } from './types';

/**
 * Previews of library pieces "in your brand": the piece is mapped to brand classes exactly as a
 * drop would map it, and Tailwind builds just those classes against the site's tokens.
 */
const BRAND_CLASS = /(?:-(?:brand|brand-foreground|brand-lg|ink|surface|muted|button|heading|body)(?:\/\d+)?$)|--border-brand/;

/** Tailwind's defaults that the brand classes and their variants rely on. */
const BASE_THEME = [
    '--spacing: 0.25rem;',
    '--breakpoint-sm: 40rem;',
    '--breakpoint-md: 48rem;',
    '--breakpoint-lg: 64rem;',
    '--breakpoint-xl: 80rem;',
    '--breakpoint-2xl: 96rem;',
];

export function brandClasses(node: SectionNode, found = new Set<string>()): string[] {
    for (const name of node.className?.split(/\s+/) ?? []) {
        if (BRAND_CLASS.test(name)) found.add(name);
    }
    node.children?.forEach((child) => brandClasses(child, found));
    return [...found];
}

export async function brandPreviewCss(kit: BrandKit, node: SectionNode): Promise<string> {
    const theme = [...BASE_THEME, ...brandThemeDeclarations(kit)].join('\n');
    const compiler = await compile(`@theme static {\n${theme}\n}\n@layer utilities {\n@tailwind utilities;\n}`);
    // The page colour fills the whole frame, not only as far as a short piece reaches.
    return `${compiler.build(brandClasses(node))}\n${brandBaseCss(kit)}\nhtml { background: var(--color-surface); }`;
}
