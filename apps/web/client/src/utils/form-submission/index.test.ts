import { describe, expect, it } from 'bun:test';
import { fieldLabel, parseSubmission } from './index';

describe('form submissions', () => {
    it('names fields in plain words', () => {
        expect(fieldLabel('full_name')).toBe('Full name');
        expect(fieldLabel('phoneNumber')).toBe('Phone number');
        expect(fieldLabel('your-message')).toBe('Your message');
    });

    it('keeps what the visitor typed and finds their email for replies', () => {
        const parsed = parseSubmission([
            ['name', 'Ada'],
            ['email', 'ada@example.com'],
            ['message', '  Hello!  '],
            ['empty', ''],
            ['_redirect', 'https://mybakery.com/thanks'],
        ]);
        expect(parsed.fields).toEqual([
            ['Name', 'Ada'],
            ['Email', 'ada@example.com'],
            ['Message', 'Hello!'],
        ]);
        expect(parsed.replyTo).toBe('ada@example.com');
        expect(parsed.redirect).toBe('https://mybakery.com/thanks');
        expect(parsed.isSpam).toBe(false);
    });

    it('spots bots and ignores unsafe redirects', () => {
        const parsed = parseSubmission([
            ['_gotcha', 'buy now'],
            ['_redirect', 'javascript:alert(1)'],
            ['email', 'not-an-email'],
        ]);
        expect(parsed.isSpam).toBe(true);
        expect(parsed.redirect).toBeNull();
        expect(parsed.replyTo).toBeNull();
    });
});
