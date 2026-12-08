/**
 * What a new website can be. Each type brings a sensible set of pages; the user can change them
 * before the AI builds the site. Labels live in `messages/*.json` under `newSite`.
 */
export type SiteTypeId =
    | 'restaurant'
    | 'salon'
    | 'services'
    | 'shop'
    | 'saas'
    | 'portfolio'
    | 'event'
    | 'other';

export type SitePageId =
    | 'home'
    | 'menu'
    | 'about'
    | 'services'
    | 'pricing'
    | 'gallery'
    | 'booking'
    | 'products'
    | 'features'
    | 'work'
    | 'schedule'
    | 'faq'
    | 'contact';

export type VibeId = 'modern' | 'minimal' | 'premium' | 'playful' | 'bold' | 'warm';

export const SITE_TYPES: { id: SiteTypeId; emoji: string; pages: SitePageId[] }[] = [
    { id: 'restaurant', emoji: '🍽️', pages: ['home', 'menu', 'about', 'gallery', 'contact'] },
    { id: 'salon', emoji: '💇', pages: ['home', 'services', 'pricing', 'booking', 'contact'] },
    { id: 'services', emoji: '💼', pages: ['home', 'services', 'about', 'faq', 'contact'] },
    { id: 'shop', emoji: '🛍️', pages: ['home', 'products', 'about', 'faq', 'contact'] },
    { id: 'saas', emoji: '🚀', pages: ['home', 'features', 'pricing', 'faq', 'contact'] },
    { id: 'portfolio', emoji: '🎨', pages: ['home', 'work', 'about', 'contact'] },
    { id: 'event', emoji: '🎟️', pages: ['home', 'schedule', 'faq', 'contact'] },
    { id: 'other', emoji: '✨', pages: ['home', 'about', 'services', 'contact'] },
];

/** Every page a user can pick, in the order they are listed. */
export const ALL_PAGES: SitePageId[] = [
    'home',
    'about',
    'services',
    'menu',
    'products',
    'features',
    'work',
    'pricing',
    'gallery',
    'booking',
    'schedule',
    'faq',
    'contact',
];

export const VIBES: VibeId[] = ['modern', 'minimal', 'premium', 'playful', 'bold', 'warm'];

/** Web address for a page id, used in the brief so the AI creates matching routes. */
export const pagePath = (page: SitePageId) => (page === 'home' ? '/' : `/${page}`);
