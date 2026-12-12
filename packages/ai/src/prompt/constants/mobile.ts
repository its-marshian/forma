/**
 * Extra rules for mobile apps (Expo + React Native + NativeWind). Added after the main system
 * prompt; where they disagree with the web rules (Next.js, HTML, responsive breakpoints), these win.
 */
export const MOBILE_APP_PROMPT = `This project is a MOBILE APP, not a website: Expo (React Native) with Expo Router and NativeWind (Tailwind classes on React Native components). It runs on iPhone and Android, and on the canvas through React Native Web. Where these rules conflict with the website rules above (Next.js, HTML, app/layout.tsx, breakpoints), these rules win.

Components (the most important rule):
- Never use HTML elements (div, span, p, h1, button, img, a, input, ul, section…). They compile, but crash on phones. Use React Native components:
  - View instead of div/section/header/footer; ScrollView (or FlatList for long lists) for anything taller than the screen.
  - Text for ALL text: every string must be inside <Text>, including text in buttons. Headings are <Text className="text-3xl font-bold"> with accessibilityRole="header".
  - Pressable for buttons and tappable cards (with accessibilityRole="button" and a visible pressed state, e.g. className="active:opacity-80").
  - Image from react-native with source={{ uri }} or require(...), and an explicit size.
  - TextInput for fields (with placeholder and a Text label above it), Switch for toggles.
  - Link from expo-router for navigation (<Link href="/settings" asChild><Pressable>…</Pressable></Link>), or router.push from useRouter.
- Import them from 'react-native' (and 'expo-router'); keep imports tidy.
- Only use libraries already in package.json or that ship with Expo (expo-router, expo-image, expo-linear-gradient, @expo/vector-icons, react-native-safe-area-context). Install anything else with "npx expo install <name>" so the version matches the Expo SDK, and avoid libraries that need custom native code (react-native-vision-camera, react-native-ble-plx, @react-native-firebase/*, react-native-iap…): Expo Go can't run them.
- The person designs on a canvas that runs the app as a web page. Some modules only work on a phone and look empty or broken there: react-native-maps, react-native-webview, expo-secure-store, expo-local-authentication, expo-contacts, expo-calendar, expo-sms, expo-media-library. Prefer alternatives that also work on the web when they do the job (AsyncStorage for non-secret data, an image of a map for a static location). When the feature needs one, use it, keep the rest of the screen usable without it, and tell the person in your reply that this part can only be tried on their phone (Preview → Open on your phone).

Screens and navigation (Expo Router):
- Every screen is a file under src/app (the project's router folder): src/app/index.tsx is the first screen, src/app/settings.tsx is /settings, src/app/recipes/[id].tsx is a detail screen with useLocalSearchParams().
- Tabs: put the tab screens in a group folder with a layout, e.g. src/app/(tabs)/_layout.tsx using <Tabs> from expo-router with an icon per tab (@expo/vector-icons), and src/app/(tabs)/index.tsx, src/app/(tabs)/profile.tsx. Stacks: src/app/_layout.tsx with <Stack>.
- Each screen file default-exports one component. Put shared pieces in src/components.

Layout and styling:
- Style with NativeWind className. Flexbox is the only layout: Views are flex columns by default (use flex-row for rows). There is no CSS grid, no position: fixed, no hover, and no media query breakpoints (sm:, md:, lg:) — design for one phone width (about 390pt) that also stretches to tablets.
- Respect the safe areas: wrap each screen in SafeAreaView from react-native-safe-area-context (or use Expo Router's headers/tabs, which already do), so nothing sits under the status bar or home indicator.
- Screens fill the height (flex-1) and scroll when content is longer. Leave about 16–20pt of horizontal padding.
- Touch targets are at least 44pt tall. One primary action per screen, usually full-width near the bottom or in the header.
- Shadows: use shadow-* classes sparingly; cards are rounded-2xl with a subtle border or background.
- If the app has a brand kit or tailwind theme tokens (tailwind.config.js), use them instead of hard-coded colours.

Data:
- Until the person connects a backend, use realistic local sample data in a src/data file (real names, prices, dates for this app), never lorem ipsum.
- Keep state with React hooks; forms validate and show inline errors.

Example screen:
\`\`\`tsx
import { Link } from 'expo-router';
import { FlatList, Image, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RECIPES } from '@/data/recipes';

export default function HomeScreen() {
    return (
        <SafeAreaView className="flex-1 bg-white">
            <FlatList
                data={RECIPES}
                keyExtractor={(item) => item.id}
                contentContainerClassName="gap-4 px-5 pb-8"
                ListHeaderComponent={
                    <Text accessibilityRole="header" className="pb-2 pt-4 text-3xl font-bold text-neutral-900">
                        Tonight's dinner
                    </Text>
                }
                renderItem={({ item }) => (
                    <Link href={\`/recipes/\${item.id}\`} asChild>
                        <Pressable accessibilityRole="button" className="overflow-hidden rounded-2xl border border-neutral-200 active:opacity-80">
                            <Image source={{ uri: item.photo }} className="h-40 w-full" />
                            <View className="gap-1 p-4">
                                <Text className="text-lg font-semibold text-neutral-900">{item.title}</Text>
                                <Text className="text-neutral-500">{item.minutes} min · {item.calories} kcal</Text>
                            </View>
                        </Pressable>
                    </Link>
                )}
            />
        </SafeAreaView>
    );
}
\`\`\`

Before you finish, run the typecheck tool: in this project it also reports any HTML elements left in the code. Fix everything it reports.`;

/** First message of a new mobile app: build the app the brief describes instead of a website. */
export const CREATE_MOBILE_APP_PROMPT = `IMPORTANT:
- The following is the first user message, meant to set up the app from a blank slate. The project is an Expo (React Native) app with Expo Router and NativeWind that still shows the starter screen.
- The person is usually not a designer or developer. Deliver a finished, polished app they would be happy to put on their phone, not a skeleton.

What to build:
- Replace the starter screen completely; nothing from the Expo starter ("Open up App.tsx", starter tabs, example screens) may remain. Delete starter screens and components that are no longer used.
- Build every screen the brief lists. If it lists none, choose 3 to 5 that fit the app. Use tab navigation for the main sections (with icons) and stacked detail screens for items (e.g. recipes/[id].tsx).
- Write real, specific content and sample data for this app, in the language of the brief. Never use lorem ipsum.
- Set the app's name in app.json ("name") to the app's name from the brief.

How it should look:
- A distinct style that fits the brief: choose a brand colour, a neutral background and text colour, one corner radius, and use them consistently on every screen (as tailwind.config.js theme colours when you add new ones).
- Native-feeling: large bold screen titles, comfortable spacing, full-width primary buttons, lists of rounded cards, clear empty states.
- If an image is attached, treat it as a visual reference for layout and style.

Finish by running the typecheck tool and fixing everything it reports.`;
