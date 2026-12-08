import { describe, expect, it } from 'bun:test';
import { pickNextSteps, type SiteFacts } from './index';

const site = (overrides: Partial<SiteFacts> = {}): SiteFacts => ({
    routes: ['/'],
    source: '<main><h1>Mary’s Bakery</h1></main>',
    phoneIssues: 0,
    defaultTitle: false,
    ...overrides,
});

describe('next steps', () => {
    it('asks to build the site while the starter page is there', () => {
        expect(pickNextSteps(site({ source: 'Get started by editing app/page.tsx' }))).toEqual(['build']);
    });

    it('puts phone problems first and fills up with evergreen ideas', () => {
        expect(pickNextSteps(site({ phoneIssues: 2 }))).toEqual(['phoneIssues', 'contactForm', 'premium']);
    });

    it('skips what the site already has', () => {
        const facts = site({
            routes: ['/', '/about', '/pricing'],
            source: '<form></form><section>Testimonials</section><h2>FAQ</h2>',
        });
        expect(pickNextSteps(facts)).toEqual(['premium', 'animations', 'friendlierCopy']);
    });

    it('rotates evergreen ideas and leaves out used ones', () => {
        expect(pickNextSteps(site(), { turn: 1, skip: ['contactForm'] })).toEqual(['testimonials', 'pricingPage', 'animations']);
    });

    it('falls back to more gaps when every evergreen idea was used', () => {
        const skip = ['premium', 'animations', 'friendlierCopy', 'moreImages'] as const;
        expect(pickNextSteps(site(), { skip: [...skip] })).toEqual(['contactForm', 'testimonials', 'pricingPage']);
    });
});
