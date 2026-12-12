import { ExternalRoutes, Routes, GET_STARTED_ROUTE } from './index';

export interface NavigationLink {
    title: string;
    href: string;
    description: string;
    external?: boolean;
}

export const PRODUCT_LINKS: NavigationLink[] = [
    {
        title: 'AI',
        href: Routes.FEATURES_AI,
        description: 'AI-powered design',
    },
    {
        title: 'AI for Frontend',
        href: Routes.FEATURES_AI_FRONTEND,
        description: 'AI constrained to your design system',
    },
    {
        title: 'Visual Builder',
        href: Routes.FEATURES_BUILDER,
        description: 'Craft on a canvas',
    },
    {
        title: 'Prototyping',
        href: Routes.FEATURES_PROTOTYPE,
        description: 'Rapid prototype creation',
    },
    {
        title: 'Claude Code',
        href: Routes.WORKFLOWS_CLAUDE_CODE,
        description: 'Visual layer for Claude Code',
    },
    {
        title: 'Vibe Coding',
        href: Routes.WORKFLOWS_VIBE_CODING,
        description: 'Team collaboration for vibe coding',
    },
    {
        title: 'All Features',
        href: Routes.FEATURES,
        description: 'See everything Lathe offers',
    },
];

/** Only the links Lathe has; see `ExternalRoutes`. */
export const RESOURCES_LINKS: NavigationLink[] = [
    { title: 'Documentation', href: ExternalRoutes.DOCS, description: 'Learn how to use Lathe' },
    { title: 'Blog', href: ExternalRoutes.BLOG, description: 'News and updates' },
    { title: 'GitHub', href: ExternalRoutes.GITHUB, description: 'View the source code' },
    { title: 'Discord', href: ExternalRoutes.DISCORD, description: 'Join our community' },
].flatMap(({ href, ...link }) => (href ? [{ ...link, href, external: true }] : []));

export const ABOUT_LINKS: NavigationLink[] = [
    {
        title: 'About Us',
        href: Routes.ABOUT,
        description: 'Learn about our mission',
    },
    {
        title: 'FAQ',
        href: Routes.FAQ,
        description: 'Common questions',
    },
    {
        title: 'Start building',
        href: GET_STARTED_ROUTE,
        description: 'Make your first site',
    },
];

export interface NavigationCategory {
    label: string;
    links: NavigationLink[];
}

export const NAVIGATION_CATEGORIES: NavigationCategory[] = [
    { label: 'Product', links: PRODUCT_LINKS },
    ...(RESOURCES_LINKS.length ? [{ label: 'Resources', links: RESOURCES_LINKS }] : []),
    { label: 'About', links: ABOUT_LINKS },
];
