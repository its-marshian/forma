/**
 * Take Lathe's editor plumbing out of a project download, so the code builds and reads as the
 * user's own. Text-based on purpose: the agent ships without Babel, and Lathe writes these bits in
 * fixed shapes (`packages/parser/src/code-edit/layout.ts`, `expo.ts`, `ids.ts`).
 *
 * - `data-oid="…"` attributes the editor adds to every JSX element
 * - the preload `<Script>`/`<script>` in the root layout (Next.js) or `+html.tsx` (Expo)
 * - `public/onlook-preload-script.js`, and for Expo `lathe-oid-babel.js` plus its babel.config entry
 */

const PRELOAD_FILE = 'onlook-preload-script.js';
const OID_BABEL_FILE = 'lathe-oid-babel.js';

/** Files Lathe adds that the user's project doesn't need. Paths are relative, with forward slashes. */
const DROPPED_FILES = new Set([`public/${PRELOAD_FILE}`, OID_BABEL_FILE]);

const SOURCE_FILE = /\.(?:[cm]?[jt]sx?)$/i;
/** Larger files are left as they are (generated or vendored code, never edited by Lathe). */
const MAX_CLEAN_BYTES = 2 * 1024 * 1024;

const OID_ATTRIBUTE = /\s+data-oid=(?:"[^"\n]*"|'[^'\n]*'|\{\s*(?:"[^"\n]*"|'[^'\n]*')\s*\})/g;
const PRELOAD_SELF_CLOSING = /\n?[ \t]*<(?:Script|script)\b[^<>]*onlook-preload-script\.js[^<>]*\/>/g;
const PRELOAD_WITH_CLOSE = /\n?[ \t]*<(Script|script)\b[^<>]*onlook-preload-script\.js[^<>]*>\s*<\/\1>/g;
const NEXT_SCRIPT_IMPORT = /^import\s+Script\s+from\s+['"]next\/script['"];?[ \t]*\r?\n/m;

/** Remove the oid plugin from babel.config.js's plugins array, keeping the array valid. */
function removeOidBabelPlugin(text: string): string {
    const ref = String.raw`(['"])\./lathe-oid-babel(?:\.js)?\1`;
    const afterComma = new RegExp(String.raw`,\s*${ref}`);
    if (afterComma.test(text)) return text.replace(afterComma, '');
    return text.replace(new RegExp(String.raw`${ref}\s*,?\s*`), '');
}

/** The cleaned text of one source file. */
export function cleanSourceText(relativePath: string, text: string): string {
    let out = text.replace(OID_ATTRIBUTE, '');
    if (out.includes(PRELOAD_FILE)) {
        out = out.replace(PRELOAD_SELF_CLOSING, '').replace(PRELOAD_WITH_CLOSE, '');
        // Lathe adds `import Script from 'next/script'` with the preload; drop it once nothing uses it.
        if (!/<Script\b/.test(out)) out = out.replace(NEXT_SCRIPT_IMPORT, '');
    }
    if (/(^|\/)babel\.config\.[cm]?js$/.test(relativePath) && out.includes('lathe-oid-babel')) {
        out = removeOidBabelPlugin(out);
    }
    return out;
}

/**
 * What to put in the download for a file: `null` to leave it out, otherwise its (possibly cleaned)
 * bytes. `relativePath` is relative to the downloaded folder, with forward slashes.
 */
export function prepareForExport(relativePath: string, data: Uint8Array): Uint8Array | null {
    if (DROPPED_FILES.has(relativePath)) return null;
    if (!SOURCE_FILE.test(relativePath) || data.length > MAX_CLEAN_BYTES) return data;
    const text = Buffer.from(data).toString('utf8');
    const cleaned = cleanSourceText(relativePath, text);
    return cleaned === text ? data : Buffer.from(cleaned, 'utf8');
}
