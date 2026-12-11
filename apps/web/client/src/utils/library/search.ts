import type { LibraryEntry } from './types';

/** Words people use for a piece that its folder or title doesn't contain. */
const ALIASES: Record<string, string[]> = {
    headers: ['navbar', 'nav', 'navigation', 'menu', 'top bar'],
    footers: ['bottom', 'links'],
    sections: ['hero', 'landing', 'banner', 'intro'],
    ctas: ['call to action', 'cta', 'signup', 'sign up'],
    'feature-grids': ['features', 'benefits', 'services'],
    faqs: ['faq', 'questions', 'accordion'],
    pricing: ['plans', 'price', 'subscription', 'tiers'],
    testimonials: ['reviews', 'quotes', 'customers', 'social proof'],
    'logo-clouds': ['logos', 'clients', 'partners', 'trusted by'],
    'team-sections': ['team', 'people', 'about', 'staff'],
    'contact-forms': ['contact', 'form', 'message', 'support'],
    'newsletter-signup': ['newsletter', 'subscribe', 'email signup', 'mailing list'],
    'blog-cards': ['blog', 'posts', 'articles', 'news'],
    'product-cards': ['product', 'shop', 'store', 'ecommerce'],
    'product-collections': ['shop', 'store', 'catalog', 'collection'],
    carts: ['cart', 'basket', 'checkout'],
    stats: ['numbers', 'metrics', 'figures', 'kpi'],
    banners: ['announcement', 'promo'],
    announcements: ['banner', 'notice'],
    'app-shells': ['layout', 'dashboard', 'sidebar', 'admin'],
    'side-menu': ['sidebar', 'navigation'],
    tables: ['table', 'data', 'list'],
    modals: ['dialog', 'popup'],
    'empty-states': ['empty', 'nothing here', 'no results'],
    'form-layouts': ['form', 'settings'],
    'page-headers': ['title', 'page title'],
    'file-uploaders': ['upload', 'dropzone'],
};

const tokenize = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 1);

/** Words an entry can be found by, with how much each counts. */
export function searchWords(entry: LibraryEntry): { name: Set<string>; category: Set<string>; extra: Set<string> } {
    return {
        name: new Set(tokenize(entry.name)),
        category: new Set([...tokenize(entry.category), ...tokenize(entry.categoryLabel)]),
        extra: new Set([...entry.tags.flatMap(tokenize), ...(ALIASES[entry.category] ?? []).flatMap(tokenize), ...tokenize(entry.group)]),
    };
}

const stem = (word: string) => word.replace(/(ies|es|s)$/, (m) => (m === 'ies' ? 'y' : ''));

/** Entries matching every word of the query, best first. An empty query matches everything, in order. */
export function searchEntries(entries: LibraryEntry[], query: string): LibraryEntry[] {
    const words = tokenize(query).map(stem);
    if (words.length === 0) return entries;
    const scored: { entry: LibraryEntry; score: number; index: number }[] = [];
    entries.forEach((entry, index) => {
        const bag = searchWords(entry);
        const has = (set: Set<string>, word: string) => [...set].some((candidate) => stem(candidate).startsWith(word));
        let score = 0;
        for (const word of words) {
            const hit = has(bag.category, word) ? 4 : has(bag.name, word) ? 3 : has(bag.extra, word) ? 2 : 0;
            if (hit === 0) return;
            score += hit;
        }
        scored.push({ entry, score, index });
    });
    return scored.sort((a, b) => b.score - a.score || a.index - b.index).map((item) => item.entry);
}
