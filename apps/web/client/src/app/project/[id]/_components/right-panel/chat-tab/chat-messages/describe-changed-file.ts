export type ChangeLabel =
    | { kind: 'page'; path: string }
    | { kind: 'layout' | 'styles' | 'images' | 'parts' };

/** Puts a changed file in words a non-developer recognises: a page, the layout, styles, images… */
export function describeChangedFile(file: string): ChangeLabel | null {
    const path = file.replace(/^src\//, '');
    const page = path.match(/^app\/(.*?)\/?page\.[jt]sx?$/);
    if (page) {
        // Route groups such as (marketing) are not part of the web address.
        const route = (page[1] ?? '').split('/').filter((part) => part && !/^\(.*\)$/.test(part)).join('/');
        return { kind: 'page', path: `/${route}` };
    }
    if (/^app\/(.*\/)?layout\.[jt]sx?$/.test(path)) return { kind: 'layout' };
    if (/\.css$/.test(path)) return { kind: 'styles' };
    if (path.startsWith('public/')) return { kind: 'images' };
    if (/^(components|app\/.*components)\//.test(path)) return { kind: 'parts' };
    return null;
}
