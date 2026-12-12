import { describe, expect, test } from 'bun:test';
import { isJsonRequest } from './csrf';

const post = (type?: string) =>
    new Request('http://localhost/api/trpc/x', { method: 'POST', headers: type ? { 'content-type': type } : {} });

describe('isJsonRequest', () => {
    test('accepts JSON, with or without a charset', () => {
        expect(isJsonRequest(post('application/json'))).toBe(true);
        expect(isJsonRequest(post('application/json; charset=utf-8'))).toBe(true);
    });

    test('rejects what a page on another origin can send without a preflight', () => {
        expect(isJsonRequest(post('text/plain'))).toBe(false);
        expect(isJsonRequest(post('application/x-www-form-urlencoded'))).toBe(false);
        expect(isJsonRequest(post('multipart/form-data; boundary=x'))).toBe(false);
        expect(isJsonRequest(post())).toBe(false);
        expect(isJsonRequest(post('application/jsonp'))).toBe(false);
    });
});
