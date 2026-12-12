import { describe, expect, test } from 'bun:test';
import { cleanSourceText, prepareForExport } from '../src/agent/export-clean';

const NEXT_LAYOUT = `import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" data-oid="a1b2c3d">
            <body className="antialiased" data-oid="x9y8z7w">
                {children}
                <Script type="module" src="/onlook-preload-script.js" id="onlook-preload-script" strategy="afterInteractive" />
            </body>
        </html>
    );
}
`;

describe('cleanSourceText', () => {
    test('takes the oids, preload script and its import out of a Next.js layout', () => {
        const out = cleanSourceText('app/layout.tsx', NEXT_LAYOUT);
        expect(out).not.toContain('data-oid');
        expect(out).not.toContain('onlook-preload-script');
        expect(out).not.toContain("from 'next/script'");
        expect(out).toContain('<html lang="en">');
        expect(out).toContain('<body className="antialiased">');
        expect(out).toContain("import './globals.css';");
    });

    test("keeps next/script when the app uses Script itself", () => {
        const own = NEXT_LAYOUT.replace('{children}', '{children}\n<Script src="https://example.com/a.js" />');
        const out = cleanSourceText('app/layout.tsx', own);
        expect(out).toContain("import Script from 'next/script';");
        expect(out).toContain('https://example.com/a.js');
        expect(out).not.toContain('onlook-preload-script');
    });

    test('removes the preload script from Expo +html.tsx, in both tag shapes', () => {
        const html = `<head>
                <script type="module" src="/onlook-preload-script.js" id="onlook-preload-script" />
                <script src="/onlook-preload-script.js"></script>
                {headNodes}
            </head>`;
        const out = cleanSourceText('src/app/+html.tsx', html);
        expect(out).not.toContain('onlook-preload-script');
        expect(out).toContain('{headNodes}');
    });

    test('removes oids in every quoting style, and nothing else', () => {
        const src = `<View data-oid="a" className="p-4"><Text data-oid='b'>Hi data-oid</Text><Pressable data-oid={"c"} /></View>`;
        expect(cleanSourceText('a.tsx', src)).toBe(
            `<View className="p-4"><Text>Hi data-oid</Text><Pressable /></View>`,
        );
    });

    test('removes the oid babel plugin from babel.config.js wherever it sits', () => {
        const only = `plugins: ['./lathe-oid-babel.js'],`;
        const last = `plugins: ['nativewind/babel', './lathe-oid-babel.js'],`;
        const first = `plugins: ["./lathe-oid-babel.js", 'react-native-reanimated/plugin'],`;
        expect(cleanSourceText('babel.config.js', only)).toBe('plugins: [],');
        expect(cleanSourceText('babel.config.js', last)).toBe(`plugins: ['nativewind/babel'],`);
        expect(cleanSourceText('babel.config.js', first)).toBe(`plugins: ['react-native-reanimated/plugin'],`);
    });
});

describe('prepareForExport', () => {
    const bytes = (s: string) => new Uint8Array(Buffer.from(s));

    test('drops the files Lathe adds', () => {
        expect(prepareForExport('public/onlook-preload-script.js', bytes('x'))).toBeNull();
        expect(prepareForExport('lathe-oid-babel.js', bytes('x'))).toBeNull();
    });

    test('leaves non-source files and untouched sources byte for byte', () => {
        const png = new Uint8Array([137, 80, 78, 71, 0, 255]);
        expect(prepareForExport('public/logo.png', png)).toBe(png);
        const plain = bytes('export const a = 1;\n');
        expect(prepareForExport('src/a.ts', plain)).toBe(plain);
        expect(prepareForExport('README.md', bytes('data-oid="x"'))).toEqual(bytes('data-oid="x"'));
    });

    test('cleans source files', () => {
        const out = prepareForExport('src/app/page.tsx', bytes('<div data-oid="q1">Hi</div>'));
        expect(Buffer.from(out!).toString()).toBe('<div>Hi</div>');
    });
});
