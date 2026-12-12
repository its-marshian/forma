/**
 * Builds the Library catalog from the cloned libraries in `/library`, into `public/library`:
 *   index.json            every piece (small; the panel and the AI search it)
 *   blocks/<file>.json    one category's element trees (loaded when needed)
 *   preview.css           the stylesheet HyperUI's previews use
 *   preview-flowbite.css  the same for Flowbite's
 *   NOTICE.md             where the pieces come from, with their licenses
 *
 * Run: `bun run build:library`. The output is committed, so the app doesn't need `/library`.
 */
import { Glob } from 'bun';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { blocksFile, type LibraryBlocks, type LibraryEntry, type LibraryIndex } from '../../src/utils/library/types';
import { flowbitePieces, previewCss } from './flowbite';
import { bodyToTree, pageTitle, usesScript } from './html-to-tree';

const ROOT = path.resolve(import.meta.dir, '../../../../..');
const HYPERUI = path.join(ROOT, 'library/websites/hyperui');
const FLOWBITE = path.join(ROOT, 'library/websites/flowbite');
const OUT = path.resolve(import.meta.dir, '../../public/library');
const GROUPS = ['marketing', 'application', 'templates', 'neobrutalism'];

const CATEGORY_LABELS: Record<string, string> = {
    ctas: 'Calls to action',
    faqs: 'FAQs',
    'app-shells': 'App shells',
    'side-menu': 'Side menus',
    'vertical-menu': 'Vertical menus',
};
const categoryLabel = (folder: string) =>
    CATEGORY_LABELS[folder] ?? folder.replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase());

/** "Icon and links on the left - Header - HyperUI" becomes "Icon and links on the left". */
function entryName(title: string, categoryFolder: string, fallbackNumber: string): string {
    const parts = title.replace(/\s*-\s*HyperUI\s*$/, '').split(/\s+-\s+/);
    const name = (parts.length > 1 ? parts.slice(0, -1).join(' - ') : parts[0]) ?? '';
    return name.trim() || `${categoryLabel(categoryFolder)} ${fallbackNumber}`;
}

async function copyrightLine(licensePath: string): Promise<string> {
    const text = await Bun.file(licensePath).text();
    return /Copyright[^\n]*/i.exec(text)?.[0]?.trim() ?? '';
}

async function build() {
    const examples = path.join(HYPERUI, 'public/examples');
    const entries: LibraryEntry[] = [];
    const blocks = new Map<string, LibraryBlocks>();
    const skipped: string[] = [];

    for await (const file of new Glob('**/*.html').scan(examples)) {
        const relative = file.replace(/\\/g, '/');
        if (relative.endsWith('-dark.html')) continue;
        const [group, category, name, ...rest] = relative.replace(/\.html$/, '').split('/');
        if (!group || !category || !name || rest.length) {
            skipped.push(relative);
            continue;
        }
        const html = await Bun.file(path.join(examples, relative)).text();
        const tree = bodyToTree(html);
        if (!tree) {
            skipped.push(relative);
            continue;
        }
        const entry: LibraryEntry = {
            id: `hyperui/${group}/${category}/${name}`,
            source: 'hyperui',
            group,
            category,
            categoryLabel: categoryLabel(category),
            name: entryName(pageTitle(html), category, name),
            tags: [],
            needsScript: usesScript(html),
        };
        entries.push(entry);
        const key = blocksFile(entry);
        blocks.set(key, { ...(blocks.get(key) ?? {}), [entry.id]: tree });
    }

    const flowbite = await flowbitePieces(FLOWBITE, categoryLabel);
    for (const { entry, tree } of flowbite) {
        entries.push(entry);
        const key = blocksFile(entry);
        blocks.set(key, { ...(blocks.get(key) ?? {}), [entry.id]: tree });
    }

    const sourceRank = (source: string) => (source === 'hyperui' ? 0 : 1);
    const groupRank = (group: string) => (GROUPS.includes(group) ? GROUPS.indexOf(group) : GROUPS.length);
    entries.sort(
        (a, b) =>
            groupRank(a.group) - groupRank(b.group) ||
            a.category.localeCompare(b.category) ||
            sourceRank(a.source) - sourceRank(b.source) ||
            a.id.localeCompare(b.id, undefined, { numeric: true }),
    );

    rmSync(OUT, { recursive: true, force: true });
    mkdirSync(path.join(OUT, 'blocks'), { recursive: true });
    const index: LibraryIndex = {
        version: 1,
        sources: [
            {
                id: 'hyperui',
                name: 'HyperUI',
                url: 'https://github.com/markmead/hyperui',
                license: 'MIT',
                copyright: await copyrightLine(path.join(HYPERUI, 'LICENSE')),
            },
            {
                id: 'flowbite',
                name: 'Flowbite',
                url: 'https://github.com/themesberg/flowbite',
                license: 'MIT',
                copyright: await copyrightLine(path.join(FLOWBITE, 'LICENSE.md')),
            },
        ],
        groups: GROUPS.filter((group) => entries.some((entry) => entry.group === group)),
        entries,
    };
    writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
    for (const [key, value] of blocks) writeFileSync(path.join(OUT, 'blocks', `${key}.json`), JSON.stringify(value));

    // The previews' stylesheet: HyperUI's compiled one, minus the web font it loads from Google.
    const css = (await Bun.file(path.join(HYPERUI, 'public/component.css')).text()).replace(/@import\s+"https:\/\/fonts\.googleapis\.com[^"]*";?/g, '');
    writeFileSync(path.join(OUT, 'preview.css'), css);
    writeFileSync(
        path.join(OUT, 'preview-flowbite.css'),
        await previewCss(flowbite.map((piece) => piece.tree), path.dirname(Bun.resolveSync('tailwindcss/package.json', import.meta.dir))),
    );

    writeFileSync(
        path.join(OUT, 'NOTICE.md'),
        [
            '# Library pieces',
            '',
            'The ready-made sections in this folder were converted from open-source libraries.',
            '',
            ...index.sources.map((source) => `- ${source.name} (${source.url}), ${source.license} license. ${source.copyright}`),
            '',
            'Each piece may be used, changed and published under that license, which asks that the copyright notice stays with substantial copies.',
            '',
        ].join('\n'),
    );

    const size = [...blocks.values()].reduce((sum, value) => sum + JSON.stringify(value).length, 0);
    console.log(`${entries.length} pieces in ${blocks.size} categories, ${Math.round(size / 1024)} KB of markup, ${entries.filter((e) => e.needsScript).length} need a script`);
    if (skipped.length) console.log('skipped:', skipped.join(', '));
}

await build();
