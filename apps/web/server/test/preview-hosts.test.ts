import { describe, expect, test } from 'bun:test';
import { upstreamForHost } from '../src/preview-hosts';

const ID = '3f2a9c1e-7b4d-4e8a-9c2f-1a2b3c4d5e6f';
const UPSTREAM = `3000-${ID}.daytonaproxy01.net`;

describe('upstreamForHost', () => {
    const dev = { proxyHost: 'preview.localhost' };
    const prod = { proxyHost: 'preview.latheai.app', upstreamDomain: 'daytonaproxy01.net' };

    test('nested dev hosts, with or without a port', () => {
        expect(upstreamForHost(`${UPSTREAM}.preview.localhost:4100`, dev)).toBe(UPSTREAM);
        expect(upstreamForHost(`${UPSTREAM.toUpperCase()}.preview.localhost`, dev)).toBe(UPSTREAM);
    });

    test('flat production hosts', () => {
        expect(upstreamForHost(`3000-${ID}.preview.latheai.app`, prod)).toBe(UPSTREAM);
    });

    test('never proxies anything that is not a Daytona preview', () => {
        expect(upstreamForHost('example.com.preview.localhost', dev)).toBeNull();
        expect(upstreamForHost(`${UPSTREAM}.preview.localhost`, prod)).toBeNull();
        expect(upstreamForHost(`evil.3000-${ID}.preview.latheai.app`, prod)).toBeNull();
        expect(upstreamForHost('preview.latheai.app', prod)).toBeNull();
        expect(upstreamForHost(`3000-${ID}.preview.latheai.app.attacker.net`, prod)).toBeNull();
    });
});
