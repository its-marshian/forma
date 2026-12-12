/**
 * Milestone 4 spike: can an Expo + Expo Router + NativeWind app run in a Daytona sandbox, render
 * its web build in Lathe's canvas, and open on a phone in Expo Go?
 *
 *   bun --env-file=../client/.env scripts/expo-spike.ts            # create a sandbox and set it up
 *   bun --env-file=../client/.env scripts/expo-spike.ts <id> check    # re-check a running sandbox
 *   bun --env-file=../client/.env scripts/expo-spike.ts <id> files    # rewrite the screens, restart
 *   bun --env-file=../client/.env scripts/expo-spike.ts <id> restart
 *   bun --env-file=../client/.env scripts/expo-spike.ts <id> delete
 *
 * Needs DAYTONA_API_KEY. The sandbox stops after 30 idle minutes. Prints the web preview URL and
 * what Expo Go would need. Throwaway: the real template is built once the approach is proven.
 */
import { Daytona } from '@daytona/sdk';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const PORT = 8081;
const APP = 'app';
const [sandboxArg, command] = process.argv.slice(2);

const api = new Daytona().v0;
type Sandbox = Awaited<ReturnType<typeof api.get>>;

async function run(sandbox: Sandbox, cmd: string, timeoutSec = 300): Promise<string> {
    const res = await sandbox.process.executeCommand(cmd, undefined, undefined, timeoutSec);
    if (res.exitCode !== 0) {
        throw new Error(`exit ${res.exitCode}: ${cmd}\n${res.result.slice(-3000)}`);
    }
    return res.result;
}

const FILES: Record<string, string> = {
    'tailwind.config.js': `/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{js,jsx,ts,tsx}'],
    presets: [require('nativewind/preset')],
    // 'media' makes NativeWind throw when the editor changes the <html> class (preload script).
    darkMode: 'class',
    theme: { extend: {} },
    plugins: [],
};
`,
    'src/global.css': '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n',
    'babel.config.js': `const latheOid = require('./lathe-oid-babel');

module.exports = function (api) {
    const platform = api.caller((caller) => caller && caller.platform);
    return {
        presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
        plugins: platform === 'web' ? [latheOid] : [],
    };
};
`,
    // React Native Web drops unknown props, so data-oid never reaches the DOM. On web builds only,
    // rewrite <View data-oid="x"> to <View dataSet={{ oid: 'x' }}>, which RN Web renders as data-oid.
    'lathe-oid-babel.js': `module.exports = function latheOid({ types: t }) {
    return {
        name: 'lathe-oid',
        visitor: {
            JSXAttribute(path) {
                const { node } = path;
                if (!t.isJSXIdentifier(node.name, { name: 'data-oid' }) || !t.isStringLiteral(node.value)) return;
                const opening = path.parentPath.node;
                // Lower-case tags are DOM elements (from +html.tsx): they keep the plain attribute.
                if (t.isJSXIdentifier(opening.name) && /^[a-z]/.test(opening.name.name)) return;
                const hasDataSet = opening.attributes.some((a) => t.isJSXAttribute(a) && t.isJSXIdentifier(a.name, { name: 'dataSet' }));
                if (hasDataSet) return;
                path.replaceWith(
                    t.jsxAttribute(
                        t.jsxIdentifier('dataSet'),
                        t.jsxExpressionContainer(t.objectExpression([t.objectProperty(t.identifier('oid'), node.value)])),
                    ),
                );
            },
        },
    };
};
`,
    'metro.config.js': `const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

module.exports = withNativeWind(getDefaultConfig(__dirname), { input: './src/global.css' });
`,
    'nativewind-env.d.ts': '/// <reference types="nativewind/types" />\n',
    'src/app/_layout.tsx': `import '../global.css';
import { Stack } from 'expo-router';

export default function Layout() {
    return <Stack screenOptions={{ headerShown: false }} />;
}
`,
    'src/app/index.tsx': `import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export default function Home() {
    return (
        <View data-oid="spike-root" className="flex-1 items-center justify-center bg-white px-6">
            <Text data-oid="spike-title" className="text-3xl font-bold text-slate-900">
                Hello from Lathe
            </Text>
            <Text data-oid="spike-body" className="mt-2 text-center text-base text-slate-500">
                Edit me on the canvas.
            </Text>
            <Link href="/about" asChild>
                <Pressable data-oid="spike-button" className="mt-6 rounded-xl bg-blue-600 px-5 py-3">
                    <Text data-oid="spike-button-label" className="font-semibold text-white">
                        About
                    </Text>
                </Pressable>
            </Link>
        </View>
    );
}
`,
    'src/app/about.tsx': `import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function About() {
    return (
        <View data-oid="about-root" className="flex-1 items-center justify-center bg-slate-50 px-6">
            <Text data-oid="about-title" className="text-2xl font-bold text-slate-900">
                About
            </Text>
            <Link href="/" className="mt-4 text-blue-600">
                Back
            </Link>
        </View>
    );
}
`,
    // The root HTML of the web build: where Lathe's preload script goes (like layout.tsx on Next.js).
    'src/app/+html.tsx': `import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

// SDK 58+: the root HTML must render headNodes/bodyNodes, or the app's scripts and CSS are left out.
export default function Root({ children }: PropsWithChildren) {
    const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
    return (
        <html lang="en" {...htmlAttributes}>
            <head>
                <meta charSet="utf-8" />
                <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
                <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
                <ScrollViewStyleReset />
                <script type="module" src="/onlook-preload-script.js" id="onlook-preload-script" />
                {headNodes}
            </head>
            <body {...bodyAttributes}>
                {children}
                {bodyNodes}
            </body>
        </html>
    );
}
`,
};

async function setUp(): Promise<Sandbox> {
    console.log('Creating sandbox…');
    const sandbox = await api.create(
        {
            // Metro needs more than the default 1 GiB: it was OOM-killed bundling the web build.
            image: 'node:22-bookworm',
            resources: { cpu: 2, memory: 4, disk: 10 },
            public: true,
            labels: { app: 'lathe', purpose: 'expo-spike' },
            autoStopInterval: 30,
        },
        { timeout: 900 },
    );
    console.log(`Sandbox ${sandbox.id}`);
    const home = (await sandbox.getUserHomeDir()) ?? '/home/daytona';
    const dir = `${home}/${APP}`;

    console.log(await run(sandbox, 'node -v; npm -v; nproc; cat /sys/fs/cgroup/memory.max; command -v curl git pgrep'));
    console.log('Creating the Expo app (default template: Expo Router + TypeScript)…');
    await run(sandbox, `cd ${home} && CI=1 npx --yes create-expo-app@latest ${APP} --template default --yes`, 900);
    console.log(await run(sandbox, `cd ${dir} && node -e "const p=require('./package.json');console.log(p.dependencies.expo, p.dependencies['expo-router'], p.dependencies['react-native'], p.dependencies['react-native-web'])"`));

    console.log('Adding NativeWind…');
    await run(sandbox, `cd ${dir} && CI=1 npx expo install nativewind@^4.2.1 react-native-reanimated react-native-safe-area-context`, 900);
    await run(sandbox, `cd ${dir} && npm install --save-dev tailwindcss@^3.4.17`, 900);

    await writeFiles(sandbox, dir);

    console.log('Type-checking…');
    console.log((await sandbox.process.executeCommand(`cd ${dir} && npx tsc --noEmit 2>&1 | tail -20`, undefined, undefined, 300)).result);

    await startDevServer(sandbox, dir);
    return sandbox;
}

/** Replace the starter's screens (SDK 58 keeps them in src/app) with the spike's. */
async function writeFiles(sandbox: Sandbox, dir: string) {
    console.log('Writing the spike screens…');
    await run(sandbox, `cd ${dir} && rm -rf app src global.css && mkdir -p src/app public`);
    for (const [file, content] of Object.entries(FILES)) {
        await sandbox.fs.uploadFile(Buffer.from(content), `${dir}/${file}`);
    }
    const preload = readFileSync(path.resolve(import.meta.dir, '../../client/public/onlook-preload-script.js'));
    await sandbox.fs.uploadFile(preload, `${dir}/public/onlook-preload-script.js`);
}

async function startDevServer(sandbox: Sandbox, dir: string) {
    console.log('Starting Metro (web + native on one port)…');
    const proxy = (await sandbox.getPreviewLink(PORT)).url.replace(/\/$/, '');
    await run(
        sandbox,
        `cd ${dir} && pkill -f "expo start" || true; (EXPO_NO_TELEMETRY=1 EXPO_PACKAGER_PROXY_URL=${proxy} nohup npx expo start --port ${PORT} --host lan > /tmp/expo.log 2>&1 &)`,
    );
    for (let i = 0; i < 120; i++) {
        const up = await sandbox.process.executeCommand(`curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:${PORT}/status`);
        if (up.result.includes('200')) return;
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    console.log((await sandbox.process.executeCommand('tail -40 /tmp/expo.log')).result);
    throw new Error('Metro did not start');
}

async function check(sandbox: Sandbox) {
    const local = `http://127.0.0.1:${PORT}`;
    console.log('\n== Inside the sandbox ==');
    const html = (await sandbox.process.executeCommand(`curl -s --max-time 180 ${local}/`, undefined, undefined, 200)).result;
    console.log('web HTML:', html.length, 'bytes; preload script tag:', html.includes('onlook-preload-script'));
    const preload = await sandbox.process.executeCommand(`curl -s -o /dev/null -w "%{http_code} %{size_download}" ${local}/onlook-preload-script.js`);
    console.log('preload script served:', preload.result);
    const manifest = await sandbox.process.executeCommand(
        `curl -s --max-time 120 -H "expo-platform: ios" -H "accept: application/expo+json,application/json" ${local}/ | head -c 600`,
        undefined,
        undefined,
        150,
    );
    console.log('Expo Go manifest (ios):', manifest.result);
    const tunnel = await sandbox.process.executeCommand('curl -s -o /dev/null -w "%{http_code}" --max-time 10 https://ngrok.com/');
    console.log('outbound https to ngrok.com:', tunnel.result || 'blocked');
    console.log((await sandbox.process.executeCommand('tail -15 /tmp/expo.log; echo memory peak MiB: $(( $(cat /sys/fs/cgroup/memory.peak) / 1048576 )); grep oom_kill /sys/fs/cgroup/memory.events')).result);

    const { url } = await sandbox.getPreviewLink(PORT);
    console.log('\n== From outside ==');
    console.log('web preview:', url);
    console.log('Expo Go URL:', url.replace(/^https:\/\//, 'exps://').replace(/\/$/, ''));
    const variants: Record<string, string>[] = [{ 'X-Daytona-Skip-Preview-Warning': 'true' }, {}];
    for (const headers of variants) {
        const res = await fetch(url, { headers: { ...headers, 'expo-platform': 'ios', accept: 'application/expo+json,application/json' } });
        const body = await res.text();
        console.log(`manifest via preview URL (${Object.keys(headers).length ? 'skip-warning header' : 'no header, like Expo Go'}):`, res.status, res.headers.get('content-type'), body.slice(0, 160).replace(/\s+/g, ' '));
    }
}

if (sandboxArg && command === 'delete') {
    await (await api.get(sandboxArg)).delete(60);
    console.log('Deleted');
} else if (sandboxArg) {
    const sandbox = await api.get(sandboxArg);
    if (String(sandbox.state) !== 'started') await sandbox.start(120);
    const dir = `${(await sandbox.getUserHomeDir()) ?? '/home/daytona'}/${APP}`;
    if (command === 'files') {
        await writeFiles(sandbox, dir);
        console.log((await sandbox.process.executeCommand(`cd ${dir} && npx tsc --noEmit 2>&1 | tail -20`, undefined, undefined, 300)).result);
    }
    if (command === 'restart' || command === 'files') await startDevServer(sandbox, dir);
    await check(sandbox);
} else {
    const sandbox = await setUp();
    await check(sandbox);
}
