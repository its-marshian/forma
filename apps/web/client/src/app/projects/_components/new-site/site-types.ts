/**
 * What a new project can be. The person first picks a kind (website, web app, mobile app), then
 * a type within it; each type brings a sensible set of pages or screens they can change before
 * the AI builds it. Labels live in `messages/*.json` under `newSite`.
 */
export type ProjectKind = 'website' | 'webApp' | 'mobileApp';

/** Kinds offered on the first step, in order. */
export const PROJECT_KINDS: { id: ProjectKind; available: boolean }[] = [
    { id: 'website', available: true },
    { id: 'webApp', available: true },
    { id: 'mobileApp', available: true },
];

export type SiteTypeId =
    | 'restaurant'
    | 'salon'
    | 'services'
    | 'shop'
    | 'saas'
    | 'portfolio'
    | 'event'
    | 'other';

export type AppTypeId = 'saas' | 'dashboard' | 'marketplace' | 'booking' | 'community' | 'tool';

export type MobileTypeId = 'fitness' | 'food' | 'booking' | 'shop' | 'community' | 'tracker' | 'other';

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
    | 'contact'
    | 'signin'
    | 'dashboard'
    | 'list'
    | 'detail'
    | 'profile'
    | 'settings';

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

export const APP_TYPES: { id: AppTypeId; emoji: string; pages: SitePageId[] }[] = [
    { id: 'saas', emoji: '🚀', pages: ['home', 'signin', 'dashboard', 'settings', 'pricing'] },
    { id: 'dashboard', emoji: '📊', pages: ['home', 'signin', 'dashboard', 'list', 'detail', 'settings'] },
    { id: 'marketplace', emoji: '🛒', pages: ['home', 'list', 'detail', 'signin', 'profile'] },
    { id: 'booking', emoji: '📅', pages: ['home', 'booking', 'dashboard', 'signin', 'settings'] },
    { id: 'community', emoji: '💬', pages: ['home', 'signin', 'list', 'detail', 'profile'] },
    { id: 'tool', emoji: '🧰', pages: ['home', 'dashboard', 'settings'] },
];

export const MOBILE_TYPES: { id: MobileTypeId; emoji: string; pages: SitePageId[] }[] = [
    { id: 'fitness', emoji: '🏋️', pages: ['home', 'schedule', 'booking', 'profile'] },
    { id: 'food', emoji: '🍔', pages: ['home', 'menu', 'detail', 'profile'] },
    { id: 'booking', emoji: '📅', pages: ['home', 'services', 'booking', 'profile'] },
    { id: 'shop', emoji: '🛍️', pages: ['home', 'products', 'detail', 'profile'] },
    { id: 'community', emoji: '💬', pages: ['home', 'list', 'detail', 'profile', 'signin'] },
    { id: 'tracker', emoji: '📈', pages: ['home', 'list', 'detail', 'settings'] },
    { id: 'other', emoji: '✨', pages: ['home', 'profile', 'settings'] },
];

/** Every page a website can have, in the order they are listed. */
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

/** Every screen a web app can have, in the order they are listed. */
export const ALL_SCREENS: SitePageId[] = [
    'home',
    'signin',
    'dashboard',
    'list',
    'detail',
    'booking',
    'profile',
    'settings',
    'pricing',
];

/** Every screen a mobile app can have, in the order they are listed. */
export const ALL_MOBILE_SCREENS: SitePageId[] = [
    'home',
    'signin',
    'list',
    'detail',
    'menu',
    'products',
    'services',
    'schedule',
    'booking',
    'profile',
    'settings',
];

export const VIBES: VibeId[] = ['modern', 'minimal', 'premium', 'playful', 'bold', 'warm'];

const PATHS: Partial<Record<SitePageId, string>> = {
    home: '/',
    signin: '/sign-in',
    list: '/items',
    detail: '/items/[id]',
};

/** Web address for a page id, used in the brief so the AI creates matching routes. */
export const pagePath = (page: SitePageId) => PATHS[page] ?? `/${page}`;
