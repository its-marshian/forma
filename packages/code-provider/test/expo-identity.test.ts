import { describe, expect, test } from 'bun:test';
import { applyExpoIdentity, expoAppIdentity } from '../src/providers/daytona/expo-identity';

describe('expoAppIdentity', () => {
    test('derives store-safe ids from the project name', () => {
        expect(expoAppIdentity('Pulse Gym')).toEqual({
            name: 'Pulse Gym',
            slug: 'pulse-gym',
            scheme: 'pulsegym',
            bundleIdentifier: 'com.pulsegym.app',
        });
    });

    test('handles accents, digits first and names with no latin letters', () => {
        expect(expoAppIdentity("Mamá's Café")).toMatchObject({ slug: 'mamas-cafe', bundleIdentifier: 'com.mamascafe.app' });
        expect(expoAppIdentity('24 Hour Fitness').bundleIdentifier).toBe('com.app24hourfitness.app');
        expect(expoAppIdentity('ジム')).toMatchObject({ name: 'ジム', slug: 'myapp', bundleIdentifier: 'com.myapp.app' });
        expect(expoAppIdentity('   ').name).toBe('My app');
    });
});

describe('applyExpoIdentity', () => {
    const appJson = JSON.stringify({
        expo: { name: 'app', slug: 'app', scheme: 'app', ios: { supportsTablet: true }, android: { edgeToEdgeEnabled: true }, plugins: ['expo-router'] },
    });

    test('sets the identity and keeps every other setting', () => {
        const out = JSON.parse(applyExpoIdentity(appJson, 'Pulse Gym')!);
        expect(out.expo).toMatchObject({
            name: 'Pulse Gym',
            slug: 'pulse-gym',
            scheme: 'pulsegym',
            ios: { supportsTablet: true, bundleIdentifier: 'com.pulsegym.app' },
            android: { edgeToEdgeEnabled: true, package: 'com.pulsegym.app' },
            plugins: ['expo-router'],
        });
    });

    test('leaves files it does not understand alone', () => {
        expect(applyExpoIdentity('not json', 'X')).toBeNull();
        expect(applyExpoIdentity('{"name":"x"}', 'X')).toBeNull();
    });
});
