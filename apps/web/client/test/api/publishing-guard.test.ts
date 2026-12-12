import { describe, expect, it } from 'bun:test';
import { DeploymentType } from '@onlook/models';
import { assertPublishingEnabled } from '../../src/server/api/routers/publish/guard';

// The test env leaves NEXT_PUBLIC_FEATURE_PUBLISHING unset: V1 is design only.
describe('publishing switch (off)', () => {
    it('refuses to put a site online', () => {
        expect(() => assertPublishingEnabled()).toThrow('Publishing is not available yet');
        expect(() => assertPublishingEnabled(DeploymentType.PREVIEW)).toThrow();
        expect(() => assertPublishingEnabled(DeploymentType.CUSTOM)).toThrow();
    });

    it('still lets existing sites come down', () => {
        expect(() => assertPublishingEnabled(DeploymentType.UNPUBLISH_PREVIEW)).not.toThrow();
        expect(() => assertPublishingEnabled(DeploymentType.UNPUBLISH_CUSTOM)).not.toThrow();
    });
});
