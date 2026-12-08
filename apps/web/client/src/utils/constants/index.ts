/** Lathe's public address (planned domain; plan Milestone 0). Used for canonical URLs and structured data. */
export const SITE_URL = 'https://getlatheai.com';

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

/**
 * Lathe's own external links. Each is `null` until Lathe has one; components hide a null link,
 * so adding one later is a one-line change here.
 */
export const ExternalRoutes: Record<
    'DOCS' | 'BLOG' | 'X' | 'GITHUB' | 'LINKEDIN' | 'YOUTUBE' | 'SUBSTACK' | 'DISCORD',
    string | null
> = {
    DOCS: null,
    BLOG: null,
    X: null,
    GITHUB: null,
    LINKEDIN: null,
    YOUTUBE: null,
    SUBSTACK: null,
    DISCORD: null,
};

/** Where "Start building" buttons on the marketing pages go (sign-in sends people on to their projects). */
export const GET_STARTED_ROUTE = Routes.PROJECTS;

export const Git = {
    MAX_COMMIT_MESSAGE_LENGTH: 72,
    MAX_COMMIT_MESSAGE_BODY_LENGTH: 500,
} as const;

export const LocalForageKeys = {
    RETURN_URL: 'returnUrl',
} as const;

/** GitHub/Google sign-in. Off until the Lathe domain and OAuth apps are set up; email sign-in is shown instead. */
export const OAUTH_LOGIN_ENABLED = false;

/** Paywall: send signed-in users without a paid plan to the "choose a plan" page (`/see-a-demo`). Off until Lathe billing exists (Milestone 6). */
export const REQUIRE_SUBSCRIPTION = false;
