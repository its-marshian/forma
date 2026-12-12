/**
 * Uploads the server secrets in apps/web/client/.env to the app Worker. Only the names are
 * printed; the values go straight to Wrangler.
 *
 *   bun deploy/cloudflare/secrets.ts            show which names would be uploaded
 *   bun deploy/cloudflare/secrets.ts --upload   upload them (sign in first: wrangler login)
 */
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const root = join(import.meta.dir, '..', '..');
const file = Bun.file(join(root, 'apps/web/client/.env'));
if (!(await file.exists())) {
    console.error('apps/web/client/.env was not found.');
    process.exit(1);
}

// NEXT_PUBLIC_* are built into the pages (see configure.ts), so they are not secrets to upload.
const secrets = Object.fromEntries(
    Object.entries(parseEnv(await file.text())).filter(
        ([name, value]) =>
            !!value &&
            !name.startsWith('NEXT_PUBLIC_') &&
            !['NODE_ENV', 'PORT', 'HOSTNAME', 'SKIP_ENV_VALIDATION'].includes(name),
    ),
);

console.log(`Server secrets in .env:\n  ${Object.keys(secrets).join('\n  ')}`);
const local = Object.entries(secrets)
    .filter(([, value]) => /localhost|127\.0\.0\.1/.test(value!))
    .map(([name]) => name);
if (local.length) {
    console.error(`These point at your own computer and will not work online: ${local.join(', ')}`);
    process.exit(1);
}

if (!process.argv.includes('--upload')) {
    console.log('\nNothing was sent. Run again with --upload to send them to Cloudflare.');
    process.exit(0);
}

const wrangler = Bun.spawn(
    ['wrangler', 'secret', 'bulk', '--config', join(import.meta.dir, 'app/wrangler.jsonc')],
    { stdin: new Blob([JSON.stringify(secrets)]), stdout: 'inherit', stderr: 'inherit' },
);
process.exit(await wrangler.exited);
