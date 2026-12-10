/**
 * Files written over `create-expo-app`'s default template to make the mobile-app starter:
 * NativeWind (Tailwind classes on React Native components) and one blank screen, as proven in
 * the Expo spike (`apps/web/server/scripts/expo-spike.ts`). The editor adds its own pieces
 * (`+html.tsx` with the preload script, the data-oid Babel plugin) when the project opens.
 */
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
};

/** Starter folders from `create-expo-app` that the blank starter replaces. */
export const EXPO_STARTER_REMOVE = ['src/app', 'src/components', 'src/hooks', 'src/constants', 'scripts', 'app-example'];
