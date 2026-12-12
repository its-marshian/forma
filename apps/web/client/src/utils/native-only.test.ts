import { describe, expect, it } from 'bun:test';
import { findNativeOnlyImports, isAppSourceFile } from './native-only';

describe('findNativeOnlyImports', () => {
    it('finds every import style and groups files per module', () => {
        const uses = findNativeOnlyImports([
            { path: 'src/app/map.tsx', content: "import MapView, { Marker } from 'react-native-maps';" },
            { path: 'src/lib/store.ts', content: 'const SecureStore = require("expo-secure-store");' },
            { path: 'src/app/near.tsx', content: "const Maps = await import('react-native-maps');" },
            { path: 'src/lib/db.ts', content: "import firestore from '@react-native-firebase/firestore';" },
            { path: 'src/app/index.tsx', content: "import { View } from 'react-native';\nimport * as Haptics from 'expo-haptics';" },
        ]);
        expect(uses.map((u) => u.module.name)).toEqual([
            'react-native-maps',
            'expo-secure-store',
            'Firebase (@react-native-firebase)',
        ]);
        expect(uses[0]?.files).toEqual(['src/app/map.tsx', 'src/app/near.tsx']);
        expect(uses[2]?.module.expoGo).toBe(false);
    });

    it('matches sub-paths but not look-alike packages', () => {
        expect(findNativeOnlyImports([{ path: 'a.ts', content: "import 'react-native-maps/lib/x';" }])).toHaveLength(1);
        expect(findNativeOnlyImports([{ path: 'a.ts', content: "import 'react-native-maps-extra';" }])).toHaveLength(0);
    });
});

describe('isAppSourceFile', () => {
    it('keeps app code and skips dependencies, native folders and tests', () => {
        expect(isAppSourceFile('src/app/index.tsx')).toBe(true);
        expect(isAppSourceFile('components/card.jsx')).toBe(true);
        expect(isAppSourceFile('node_modules/react-native-maps/index.js')).toBe(false);
        expect(isAppSourceFile('ios/Pods/x.ts')).toBe(false);
        expect(isAppSourceFile('src/app/index.test.tsx')).toBe(false);
        expect(isAppSourceFile('expo-env.d.ts')).toBe(false);
        expect(isAppSourceFile('assets/logo.png')).toBe(false);
    });
});
