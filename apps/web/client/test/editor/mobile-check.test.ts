import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import type { EditorEngine } from '../../src/components/store/editor/engine';
import { MobileCheckManager, PHONE_MAX_WIDTH, type MobileIssue } from '../../src/components/store/editor/mobile-check';

interface FakeFrame {
    frame: { dimension: { width: number } };
    view?: { checkMobileLayout: () => Promise<unknown> };
}

/** A class instance, as the real engine is: MobX would deep-copy a plain object and its Map. */
class FakeEngine {
    constructor(public frames: Map<string, FakeFrame>) {}
}

const ISSUE = { kind: 'overflow' } as unknown as MobileIssue;

describe('MobileCheckManager', () => {
    let frames: Map<string, FakeFrame>;
    let manager: MobileCheckManager;
    let checkMobileLayout: ReturnType<typeof mock>;

    beforeEach(() => {
        checkMobileLayout = mock(async () => [ISSUE]);
        frames = new Map<string, FakeFrame>([
            ['phone', { frame: { dimension: { width: 390 } }, view: { checkMobileLayout } }],
            ['desktop', { frame: { dimension: { width: 1440 } }, view: { checkMobileLayout } }],
        ]);
        manager = new MobileCheckManager(new FakeEngine(frames) as unknown as EditorEngine);
    });

    afterEach(() => manager.clear());

    it('treats screens narrower than the md breakpoint as phones', () => {
        expect(manager.isPhone('phone')).toBe(true);
        expect(manager.isPhone('desktop')).toBe(false);
        expect(manager.isPhone('missing')).toBe(false);
        frames.set('edge', { frame: { dimension: { width: PHONE_MAX_WIDTH } } });
        expect(manager.isPhone('edge')).toBe(false);
    });

    it('stores the issues a phone screen reports', async () => {
        await manager.run('phone');
        expect(manager.issues.get('phone')).toEqual([ISSUE]);
    });

    it('never checks desktop screens', async () => {
        await manager.run('desktop');
        expect(checkMobileLayout).not.toHaveBeenCalled();
        expect(manager.issues.has('desktop')).toBe(false);
    });

    it('shows no result when an old preload script returns nothing', async () => {
        checkMobileLayout.mockImplementation(async () => undefined);
        await manager.run('phone');
        expect(manager.issues.has('phone')).toBe(false);
    });

    it('survives a failed check', async () => {
        checkMobileLayout.mockImplementation(async () => {
            throw new Error('frame gone');
        });
        const warn = console.warn;
        console.warn = () => undefined;
        try {
            await manager.run('phone');
        } finally {
            console.warn = warn;
        }
        expect(manager.issues.has('phone')).toBe(false);
    });

    it('drops old results when a screen is resized past phone width', async () => {
        await manager.run('phone');
        frames.set('phone', { frame: { dimension: { width: 1024 } }, view: { checkMobileLayout } });
        manager.schedule('phone');
        expect(manager.issues.has('phone')).toBe(false);
    });

    it('debounces repeated changes into one check', async () => {
        const realSetTimeout = globalThis.setTimeout;
        const pending: (() => void)[] = [];
        globalThis.setTimeout = ((fn: () => void) => {
            pending.push(fn);
            return pending.length as unknown as ReturnType<typeof setTimeout>;
        }) as typeof setTimeout;
        try {
            manager.schedule('phone');
            manager.schedule('phone');
            manager.schedule('phone');
        } finally {
            globalThis.setTimeout = realSetTimeout;
        }
        // Each schedule queues a timer but clears the previous one; only the last should run.
        pending.at(-1)?.();
        await Promise.resolve();
        await Promise.resolve();
        expect(checkMobileLayout).toHaveBeenCalledTimes(1);
        expect(manager.issues.get('phone')).toEqual([ISSUE]);
    });
});
