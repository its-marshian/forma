export const Routes = {
    // Landing page
    HOME: '/',
    PRICING: '/pricing',
    FAQ: '/faq',
    ABOUT: '/about',
    CAREERS: '/careers',
    SITEMAP: '/site-map',
    FEATURES: '/features',
    FEATURES_AI: '/features/ai',
    FEATURES_AI_FRONTEND: '/features/ai-for-frontend',
    FEATURES_BUILDER: '/features/builder',
    FEATURES_PROTOTYPE: '/features/prototype',

    // Workflows
    WORKFLOWS: '/workflows',
    WORKFLOWS_CLAUDE_CODE: '/workflows/claude-code',
    WORKFLOWS_VIBE_CODING: '/workflows/vibe-coding',

    // Auth
    LOGIN: '/login',
    AUTH_CALLBACK: '/auth/callback',
    AUTH_CODE_ERROR: '/auth/auth-code-error',
    AUTH_REDIRECT: '/auth/redirect',
    DEMO_ONLY: '/see-a-demo',

    // Dashboard
    PROJECTS: '/projects',
    PROJECTS_MINE: '/projects/mine',
    PROJECTS_SHARED: '/projects/shared',
    PROJECTS_TEMPLATES: '/projects/templates',
    PROJECTS_TRASH: '/projects/trash',
    PROJECT: '/project',
    IMPORT_PROJECT: '/projects/import',
    IMPORT_GITHUB: '/projects/import/github',

    // Callback
    CALLBACK_STRIPE_SUCCESS: '/callback/stripe/success',
    CALLBACK_STRIPE_CANCEL: '/callback/stripe/cancel',
    CALLBACK_GITHUB_INSTALL: '/callback/github/install',
} as const;

export const ExternalRoutes = {
    DOCS: 'https://docs.onlook.com',
    BLOG: 'https://onlook.substack.com',
    X: 'https://x.com/onlookdev',
    GITHUB: 'https://github.com/onlook-dev/onlook',
    CONTACT: 'mailto:contact@onlook.com',
    LINKEDIN: 'https://www.linkedin.com/company/onlook-dev/',
    YOUTUBE: 'https://www.youtube.com/@onlookdev',
    SUBSTACK: 'https://onlook.substack.com/',
    DISCORD: 'https://discord.gg/ZZzadNQtns',
    BOOK_DEMO: 'https://meetings.hubspot.com/daniel-onlook/onboarding-to-onlook-with-daniel',
};

export const Git = {
    MAX_COMMIT_MESSAGE_LENGTH: 72,
    MAX_COMMIT_MESSAGE_BODY_LENGTH: 500,
} as const;

export const LocalForageKeys = {
    RETURN_URL: 'returnUrl',
} as const;

/** GitHub/Google sign-in. Off until the Lathe domain and OAuth apps are set up; email sign-in is shown instead. */
export const OAUTH_LOGIN_ENABLED = false;

/** Onlook's paywall: send users without a paid plan to the "Book a demo" page. Off until Lathe billing exists (Milestone 6). */
export const REQUIRE_SUBSCRIPTION = false;
