import { describe, expect, it } from 'bun:test';
import { mapToBrowserUrl, mapToStoredUrl, type PreviewProxyConfig } from './preview-proxy-hosts';

const ID = '3f2a9c1e-7b4d-4e8a-9c2f-1a2b3c4d5e6f';
const DAYTONA = `https://3000-${ID}.daytonaproxy01.net/menu?x=1#top`;

const dev: PreviewProxyConfig = { proxy: new URL('http://preview.localhost:4100') };
const prod: PreviewProxyConfig = {
    proxy: new URL('https://preview.getlatheai.com'),
    upstreamDomain: 'daytonaproxy01.net',
};

describe('preview proxy hosts, nested (dev)', () => {
    it('round-trips a Daytona preview URL', () => {
        const browser = mapToBrowserUrl(DAYTONA, dev);
        expect(browser).toBe(`http://3000-${ID}.daytonaproxy01.net.preview.localhost:4100/menu?x=1#top`);
        expect(mapToStoredUrl(browser, dev)).toBe(DAYTONA);
    });
});

describe('preview proxy hosts, flat (production)', () => {
    it('keeps only the first label so one wildcard certificate covers it', () => {
        const browser = mapToBrowserUrl(DAYTONA, prod);
        expect(browser).toBe(`https://3000-${ID}.preview.getlatheai.com/menu?x=1#top`);
        expect(mapToStoredUrl(browser, prod)).toBe(DAYTONA);
    });

    it('leaves Daytona hosts on another domain alone', () => {
        const other = `https://3000-${ID}.daytonaproxy02.net/`;
        expect(mapToBrowserUrl(other, prod)).toBe(other);
    });

    it('rejects nested labels on the production host', () => {
        const nested = `https://evil.3000-${ID}.preview.getlatheai.com/`;
        expect(mapToStoredUrl(nested, prod)).toBe(nested);
    });
});

describe('preview proxy hosts, anything else', () => {
    it('leaves non-preview URLs alone', () => {
        for (const url of ['https://example.com/', 'http://localhost:3000/', 'not a url']) {
            expect(mapToBrowserUrl(url, prod)).toBe(url);
            expect(mapToStoredUrl(url, prod)).toBe(url);
            expect(mapToBrowserUrl(url, dev)).toBe(url);
        }
    });
});
