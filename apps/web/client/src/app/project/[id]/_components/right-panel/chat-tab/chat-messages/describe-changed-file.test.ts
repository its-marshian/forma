import { describe, expect, it } from 'bun:test';
import { describeChangedFile } from './describe-changed-file';

describe('describeChangedFile', () => {
    it('names pages by their web address', () => {
        expect(describeChangedFile('app/page.tsx')).toEqual({ kind: 'page', path: '/' });
        expect(describeChangedFile('src/app/about/page.tsx')).toEqual({ kind: 'page', path: '/about' });
        expect(describeChangedFile('app/(marketing)/pricing/page.jsx')).toEqual({ kind: 'page', path: '/pricing' });
    });

    it('groups the rest into things a non-developer recognises', () => {
        expect(describeChangedFile('app/layout.tsx')).toEqual({ kind: 'layout' });
        expect(describeChangedFile('app/globals.css')).toEqual({ kind: 'styles' });
        expect(describeChangedFile('public/logo.png')).toEqual({ kind: 'images' });
        expect(describeChangedFile('components/header.tsx')).toEqual({ kind: 'parts' });
        expect(describeChangedFile('package.json')).toBeNull();
    });
});
