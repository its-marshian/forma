import { describe, expect, it } from 'bun:test';
import { expoGoUrl, isLocalHost } from './expo-go';

describe('expoGoUrl', () => {
    it('uses exps:// for the https sandbox preview', () => {
        expect(expoGoUrl('https://8081-abc.daytonaproxy01.net/')).toBe('exps://8081-abc.daytonaproxy01.net');
    });

    it('uses exp:// for http and keeps the port', () => {
        expect(expoGoUrl('http://192.168.1.5:8081')).toBe('exp://192.168.1.5:8081');
    });

    it('opens the current screen as a deep link', () => {
        expect(expoGoUrl('https://8081-abc.daytonaproxy01.net/recipes/42/')).toBe(
            'exps://8081-abc.daytonaproxy01.net/--/recipes/42',
        );
    });

    it('rejects anything that is not a web URL', () => {
        expect(expoGoUrl('not a url')).toBeNull();
        expect(expoGoUrl('ftp://example.com')).toBeNull();
    });
});

describe('isLocalHost', () => {
    it('spots addresses only this computer can open', () => {
        expect(isLocalHost('http://localhost:8081')).toBe(true);
        expect(isLocalHost('http://8081-abc.daytonaproxy01.net.preview.localhost:4100')).toBe(true);
        expect(isLocalHost('https://8081-abc.daytonaproxy01.net')).toBe(false);
    });
});
