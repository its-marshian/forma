export interface GitHubAppConfig {
    appId: string;
    privateKey: string;
    slug: string;
    /**
     * The app's OAuth client, used to check that the person finishing an installation can reach
     * it ("Request user authorization (OAuth) during installation" must be on). Optional here so
     * the rest of the app works without it; saving an installation refuses without it.
     */
    clientId?: string;
    clientSecret?: string;
}

/**
 * Validate GitHub App configuration
 */
export function validateGitHubAppConfig(config: Partial<GitHubAppConfig>): config is GitHubAppConfig {
    return !!(
        config.appId &&
        config.privateKey &&
        config.slug
    );
}

/**
 * Get GitHub App configuration from environment variables
 * Throws an error if configuration is invalid
 */
export function getGitHubAppConfig(): GitHubAppConfig {
    const config = {
        appId: process.env.GITHUB_APP_ID,
        privateKey: process.env.GITHUB_APP_PRIVATE_KEY,
        slug: process.env.GITHUB_APP_SLUG,
        clientId: process.env.GITHUB_APP_CLIENT_ID || undefined,
        clientSecret: process.env.GITHUB_APP_CLIENT_SECRET || undefined,
    };

    if (!validateGitHubAppConfig(config)) {
        throw new Error('GitHub App configuration is missing or invalid. Please check your environment variables: GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY, GITHUB_APP_SLUG');
    }

    return config;
}