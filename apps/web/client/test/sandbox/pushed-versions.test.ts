import { describe, expect, it } from 'bun:test';
import { PushedVersions } from '../../src/services/sync-engine/pushed-versions';

describe('PushedVersions', () => {
    it('treats a late echo of an earlier push as stale', () => {
        const pushed = new PushedVersions();
        pushed.add('/src/app/page.tsx', 'gap');
        pushed.add('/src/app/page.tsx', 'gap+opacity');
        // The sandbox reports the first write after the second is already local.
        expect(pushed.isStaleEcho('src/app/page.tsx', 'gap', 'gap+opacity')).toBe(true);
    });

    it('lets through changes made in the sandbox', () => {
        const pushed = new PushedVersions();
        pushed.add('src/app/page.tsx', 'mine');
        expect(pushed.isStaleEcho('src/app/page.tsx', 'agent-edit', 'mine')).toBe(false);
    });

    it('forgets earlier pushes once the latest is confirmed', () => {
        const pushed = new PushedVersions();
        pushed.add('src/a.tsx', 'v1');
        pushed.add('src/a.tsx', 'v2');
        expect(pushed.isStaleEcho('src/a.tsx', 'v2', 'v2')).toBe(false);
        // A later sandbox change back to v1 (say, the AI reverting) is real, not an echo.
        expect(pushed.isStaleEcho('src/a.tsx', 'v1', 'v2')).toBe(false);
    });
});
