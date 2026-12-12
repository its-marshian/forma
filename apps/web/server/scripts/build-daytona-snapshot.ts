/**
 * Build the Daytona template snapshot that every new Lathe project starts from.
 *
 *   bun --env-file=../client/.env scripts/build-daytona-snapshot.ts [snapshot-name]
 *   bun --env-file=../client/.env scripts/build-daytona-snapshot.ts --expo [snapshot-name]   (mobile apps)
 *
 * Needs DAYTONA_API_KEY. Bundles the agent, then sets up a sandbox and snapshots it.
 */
import { DAYTONA_EXPO_SNAPSHOT, DAYTONA_NEXTJS_SNAPSHOT, DaytonaProvider } from '@onlook/code-provider/src/providers/daytona';
import path from 'node:path';

const args = process.argv.slice(2);
const expo = args.includes('--expo');
const name = args.find((arg) => !arg.startsWith('--')) ?? (expo ? DAYTONA_EXPO_SNAPSHOT : DAYTONA_NEXTJS_SNAPSHOT);
const root = path.resolve(import.meta.dir, '..');

const build = await Bun.build({
    entrypoints: [path.join(root, 'src/index.ts')],
    target: 'bun',
    minify: true,
});
if (!build.success || !build.outputs[0]) {
    console.error(build.logs);
    process.exit(1);
}
const agentBundle = new Uint8Array(await build.outputs[0].arrayBuffer());
console.log(`Agent bundle: ${(agentBundle.length / 1024).toFixed(0)} KiB`);

await DaytonaProvider.buildTemplateSnapshot({ name, agentBundle, kind: expo ? 'expo' : 'nextjs', log: (line) => console.log(line) });
