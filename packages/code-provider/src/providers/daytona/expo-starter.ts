/**
 * Files written over `create-expo-app`'s default template to make the mobile-app starter:
 * NativeWind (Tailwind classes on React Native components) and one blank screen, as proven in
 * the Expo spike (`apps/web/server/scripts/expo-spike.ts`). The editor adds its own pieces
 * (`+html.tsx` with the preload script, the data-oid Babel plugin) when the project opens.
 */
/** The starter's README: running the app, and getting it onto the App Store and Google Play with EAS. */
const EXPO_README = `# Your mobile app

Built with [Expo](https://expo.dev) and React Native, designed in Lathe. Styling uses
[NativeWind](https://www.nativewind.dev) (Tailwind classes on React Native components).

## Run it on your computer

1. Install [Node.js](https://nodejs.org) 20 or newer.
2. In this folder, run \`npm install\`, then \`npx expo start\`.
3. Scan the QR code with the Expo Go app on your phone, or press \`w\` to open it in a browser.

## Put it on the App Store and Google Play

Apps are built and submitted with Expo's EAS service. You need:

- a free [Expo account](https://expo.dev/signup);
- for iPhone: an [Apple Developer Program](https://developer.apple.com/programs/) membership;
- for Android: a [Google Play developer account](https://play.google.com/console/signup).

**Before your first store build**, open \`app.json\` and check:

- \`name\`: the name shown under the app icon.
- \`ios.bundleIdentifier\` and \`android.package\`: your app's permanent ID in the stores. They
  start out as \`com.<your app>.app\`; change them to your own domain written backwards, such as
  \`com.yourcompany.yourapp\`. **They can't be changed once the app is in a store.**
- The icon and splash screen in \`assets/images\`.

Then, in this folder:

\`\`\`sh
npm install --global eas-cli
eas login
eas init                                   # links this folder to your Expo account
eas build --platform ios --profile production
eas build --platform android --profile production
eas submit --platform ios                  # uploads the build to App Store Connect
eas submit --platform android              # uploads the build to Google Play
\`\`\`

EAS asks for your Apple and Google accounts the first time and can create the signing
certificates for you. Store review, screenshots and listings are done in App Store Connect and
the Google Play Console.

To try a build on your own phones before the stores, use \`--profile preview\`: EAS gives you a
link to install it.

More: [EAS Build](https://docs.expo.dev/build/introduction/) and
[EAS Submit](https://docs.expo.dev/submit/introduction/).
`;

export const EXPO_STARTER_FILES: Record<string, string> = {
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
    'babel.config.js': `module.exports = function (api) {
    api.cache(true);
    return {
        presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    };
};
`,
    'metro.config.js': `const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

module.exports = withNativeWind(getDefaultConfig(__dirname), { input: './src/global.css' });
`,
    // The CSS module declaration: newer TypeScript checks side-effect imports like '../global.css'.
    'nativewind-env.d.ts': '/// <reference types="nativewind/types" />\n\ndeclare module \'*.css\';\n',
    'src/app/_layout.tsx': `import '../global.css';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <Stack screenOptions={{ headerShown: false }} />
        </SafeAreaProvider>
    );
}
`,
    'src/app/index.tsx': `import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
    return (
        <SafeAreaView className="flex-1 bg-white">
            <View className="flex-1 items-center justify-center px-6">
                <Text className="text-center text-3xl font-bold text-neutral-900">Your app starts here</Text>
                <Text className="mt-3 text-center text-base text-neutral-500">
                    Describe what you want to build and Lathe designs it with you.
                </Text>
            </View>
        </SafeAreaView>
    );
}
`,
    // EAS Build profiles: `preview` installs on testers' phones, `production` goes to the stores.
    'eas.json': `${JSON.stringify(
        {
            cli: { version: '>= 16.0.0', appVersionSource: 'remote' },
            build: {
                preview: { distribution: 'internal' },
                production: { autoIncrement: true },
            },
            submit: { production: {} },
        },
        null,
        2,
    )}\n`,
    'README.md': EXPO_README,
};

/** Starter folders from `create-expo-app` that the blank starter replaces. */
export const EXPO_STARTER_REMOVE = ['src/app', 'src/components', 'src/hooks', 'src/constants', 'scripts', 'app-example'];
