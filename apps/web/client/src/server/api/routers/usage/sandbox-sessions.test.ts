import { describe, expect, test } from 'bun:test';
import { billableSandboxMs, continuesSession, SANDBOX_IDLE_TAIL_MS } from './sandbox-sessions';

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 10, 12, 0) + minutes * 60_000);

describe('continuesSession', () => {
    test('extends a session on the next beats, starts a new one after a gap', () => {
        expect(continuesSession(at(0), at(1))).toBe(true);
        expect(continuesSession(at(0), at(3))).toBe(true);
        expect(continuesSession(at(0), at(3.5))).toBe(false);
        expect(continuesSession(null, at(0))).toBe(false);
        expect(continuesSession(at(5), at(4))).toBe(false);
    });
});

describe('billableSandboxMs', () => {
    test('adds the idle time before auto-stop to every session', () => {
        const ms = billableSandboxMs([
            { startedAt: at(0), lastSeenAt: at(30) },
            { startedAt: at(60), lastSeenAt: at(60) },
        ]);
        expect(ms).toBe(30 * 60_000 + 2 * SANDBOX_IDLE_TAIL_MS);
    });
});
