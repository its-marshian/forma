import { createAppAuth } from '@octokit/auth-app';
import { Octokit } from '@octokit/rest';
import { getGitHubAppConfig } from './config';

/**
 * Create an authenticated Octokit instance for a specific installation
 */
/**
 * A token that can only read and write the contents of one repository, for a `git push` or
 * `git fetch` from a sandbox. GitHub expires it after an hour.
 */
export async function createRepoContentsToken(
    installationId: string,
    repositoryId: number,
): Promise<{ token: string; expiresAt: string }> {
    const config = getGitHubAppConfig();
    const auth = createAppAuth({ appId: config.appId, privateKey: config.privateKey });
    const result = await auth({
        type: 'installation',
        installationId: parseInt(installationId, 10),
        repositoryIds: [repositoryId],
        permissions: { contents: 'write' },
    });
    return { token: result.token, expiresAt: result.expiresAt };
}

/**
 * Whether the GitHub user who just installed (or reconfigured) the app can reach installation
 * `installationId`. Installation ids are small public numbers, so an id from the callback URL
 * alone proves nothing; the OAuth `code` GitHub sends with it does.
 */
export async function userCanAccessInstallation(code: string, installationId: string): Promise<boolean> {
    const { clientId, clientSecret } = getGitHubAppConfig();
    if (!clientId || !clientSecret) {
        throw new Error('GITHUB_APP_CLIENT_ID and GITHUB_APP_CLIENT_SECRET are required to connect GitHub');
    }
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code }),
    });
    const tokenData = (await tokenResponse.json()) as { access_token?: string };
    if (!tokenData.access_token) return false;

    const userOctokit = new Octokit({ auth: tokenData.access_token });
    const installations = await userOctokit.paginate(
        userOctokit.rest.apps.listInstallationsForAuthenticatedUser,
        { per_page: 100 },
    );
    return installations.some((installation) => String(installation.id) === installationId);
}

export function createInstallationOctokit(installationId: string): Octokit {
    const config = getGitHubAppConfig();
    if (!installationId || installationId.trim() === '') {
        throw new Error('Installation ID is required and cannot be empty.');
    }

    return new Octokit({
        authStrategy: createAppAuth,
        auth: {
            appId: config.appId,
            privateKey: config.privateKey,
            installationId: parseInt(installationId, 10),
        },
    });
}