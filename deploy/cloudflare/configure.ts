/**
 * Writes app/wrangler.generated.jsonc: wrangler.jsonc plus the NEXT_PUBLIC_* values Next.js needs
 * while the image is built. They come from the environment (GitHub variables in the deploy
 * workflow) and end up in the pages sent to browsers, so none of them is a secret.
 */
import { join } from 'node:path';

const REQUIRED = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'];
const DEFAULTS: Record<string, string> = {
    NEXT_PUBLIC_SITE_URL: 'https://latheai.app',
    NEXT_PUBLIC_PREVIEW_PROXY_URL: 'https://latheai.tech',
    NEXT_PUBLIC_PREVIEW_UPSTREAM_DOMAIN: 'daytonaproxy01.net',
};
const OPTIONAL = [
    'NEXT_PUBLIC_POSTHOG_KEY',
    'NEXT_PUBLIC_POSTHOG_HOST',
    'NEXT_PUBLIC_GLEAP_API_KEY',
    'NEXT_PUBLIC_FEATURE_COLLABORATION',
    'NEXT_PUBLIC_FEATURE_PUBLISHING',
    'NEXT_PUBLIC_HOSTING_DOMAIN',
];

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length) {
    console.error(`Set ${missing.join(' and ')} first.`);
    process.exit(1);
}

const buildVars: Record<string, string> = {};
for (const name of [...REQUIRED, ...Object.keys(DEFAULTS), ...OPTIONAL]) {
    const value = process.env[name] || DEFAULTS[name];
    if (value) buildVars[name] = value;
}

const app = join(import.meta.dir, 'app');
const source = await Bun.file(join(app, 'wrangler.jsonc')).text();
// Comments in wrangler.jsonc are whole lines, so dropping them leaves plain JSON.
const config = JSON.parse(source.replace(/^\s*\/\/.*$/gm, ''));
config.containers[0].images.app.build_vars = buildVars;
await Bun.write(join(app, 'wrangler.generated.jsonc'), JSON.stringify(config, null, 4) + '\n');
console.log(`Wrote app/wrangler.generated.jsonc with ${Object.keys(buildVars).join(', ')}`);
