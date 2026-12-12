import type { Provider } from '@onlook/code-provider';
import { NEXT_JS_FILE_EXTENSIONS, ONLOOK_DEV_PRELOAD_SCRIPT_PATH, ONLOOK_DEV_PRELOAD_SCRIPT_SRC } from '@onlook/constants';
import { RouterType, type RouterConfig } from '@onlook/models';
import {
    addLatheOidBabelPlugin,
    EXPO_BABEL_CONFIG,
    EXPO_HTML_FILE,
    getAstFromContent,
    getContentFromAst,
    getExpoHtmlTemplate,
    getExpoMajorVersion,
    injectExpoPreloadScript,
    injectPreloadScript,
    LATHE_OID_BABEL_FILE,
    LATHE_OID_BABEL_PLUGIN,
} from '@onlook/parser';
import { isRootLayoutFile, normalizePath } from '@onlook/utility';
import path from 'path';

export async function copyPreloadScriptToPublic(provider: Provider, routerConfig: RouterConfig): Promise<void> {
    try {
        try {
            await provider.createDirectory({ args: { path: 'public' } });
        } catch {
            // Directory might already exist, ignore error
        }

        const scriptResponse = await fetch(ONLOOK_DEV_PRELOAD_SCRIPT_SRC);
        await provider.writeFile({
            args: {
                path: ONLOOK_DEV_PRELOAD_SCRIPT_PATH,
                content: await scriptResponse.text(),
                overwrite: true
            }
        });

        await injectPreloadScriptIntoLayout(provider, routerConfig);
    } catch (error) {
        console.error('[PreloadScript] Failed to copy preload script:', error);
    }
}

export async function injectPreloadScriptIntoLayout(provider: Provider, routerConfig: RouterConfig): Promise<void> {
    if (!routerConfig) {
        throw new Error('Could not detect router type for script injection. This is required for iframe communication.');
    }
    if (routerConfig.type === RouterType.EXPO) {
        await prepareExpoWebBuild(provider, routerConfig);
        return;
    }

    const result = await provider.listFiles({ args: { path: routerConfig.basePath } });
    const [layoutFile] = result.files.filter(file =>
        file.type === 'file' && isRootLayoutFile(`${routerConfig.basePath}/${file.name}`, routerConfig.type)
    );

    if (!layoutFile) {
        throw new Error(`No layout files found in ${routerConfig.basePath}`);
    }

    const layoutPath = `${routerConfig.basePath}/${layoutFile.name}`;

    const layoutResponse = await provider.readFile({ args: { path: layoutPath } });
    if (typeof layoutResponse.file.content !== 'string') {
        throw new Error(`Layout file ${layoutPath} is not a text file`);
    }

    const content = layoutResponse.file.content;
    const ast = getAstFromContent(content);
    if (!ast) {
        throw new Error(`Failed to parse layout file: ${layoutPath}`);
    }

    injectPreloadScript(ast);
    const modifiedContent = await getContentFromAst(ast, content);

    await provider.writeFile({
        args: {
            path: layoutPath,
            content: modifiedContent,
            overwrite: true
        }
    });
}

export async function getLayoutPath(routerConfig: RouterConfig, fileExists: (path: string) => Promise<boolean>): Promise<string | null> {
    if (!routerConfig) {
        console.log('Could not detect Next.js router type');
        return null;
    }
    // Expo has no Next.js root layout (fonts and other layout edits don't apply yet).
    if (routerConfig.type === RouterType.EXPO) {
        return null;
    }

    let layoutFileName: string;

    if (routerConfig.type === RouterType.PAGES) {
        layoutFileName = '_app';
    } else {
        layoutFileName = 'layout';
    }

    for (const extension of NEXT_JS_FILE_EXTENSIONS) {
        const layoutPath = path.join(routerConfig.basePath, `${layoutFileName}${extension}`);
        if (await fileExists(layoutPath)) {
            return normalizePath(layoutPath);
        }
    }

    console.log('Could not find layout file');
    return null;
}

async function readTextFile(provider: Provider, filePath: string): Promise<string | null> {
    try {
        const response = await provider.readFile({ args: { path: filePath } });
        return typeof response.file.content === 'string' ? response.file.content : null;
    } catch {
        return null;
    }
}

async function writeTextFile(provider: Provider, filePath: string, content: string): Promise<void> {
    await provider.writeFile({ args: { path: filePath, content, overwrite: true } });
}

/**
 * Expo Router projects: put the preload script in the web build's root HTML (`+html.tsx`, created
 * if missing) and add the Babel plugin that keeps `data-oid` on React Native Web elements.
 */
export async function prepareExpoWebBuild(provider: Provider, routerConfig: RouterConfig): Promise<void> {
    const htmlPath = `${routerConfig.basePath}/${EXPO_HTML_FILE}`;
    const html = await readTextFile(provider, htmlPath);
    if (html === null) {
        const packageJson = await readTextFile(provider, 'package.json');
        await writeTextFile(provider, htmlPath, getExpoHtmlTemplate(packageJson ? getExpoMajorVersion(packageJson) : null));
    } else {
        const ast = getAstFromContent(html);
        if (!ast) {
            throw new Error(`Failed to parse ${htmlPath}`);
        }
        if (injectExpoPreloadScript(ast)) {
            await writeTextFile(provider, htmlPath, await getContentFromAst(ast, html));
        }
    }

    if ((await readTextFile(provider, LATHE_OID_BABEL_FILE)) !== LATHE_OID_BABEL_PLUGIN) {
        await writeTextFile(provider, LATHE_OID_BABEL_FILE, LATHE_OID_BABEL_PLUGIN);
    }
    const babelConfig = await readTextFile(provider, 'babel.config.js');
    if (babelConfig === null) {
        await writeTextFile(provider, 'babel.config.js', EXPO_BABEL_CONFIG);
        return;
    }
    const babelAst = getAstFromContent(babelConfig);
    if (babelAst && addLatheOidBabelPlugin(babelAst)) {
        await writeTextFile(provider, 'babel.config.js', await getContentFromAst(babelAst, babelConfig));
    } else if (!babelConfig.includes(LATHE_OID_BABEL_FILE)) {
        console.warn(`[PreloadScript] Could not add ./${LATHE_OID_BABEL_FILE} to babel.config.js; elements may not be selectable on the canvas.`);
    }
}
