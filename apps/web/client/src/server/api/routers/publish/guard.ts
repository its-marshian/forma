import { isPublishingEnabled } from '@/utils/features';
import { DeploymentType } from '@onlook/models';
import { TRPCError } from '@trpc/server';

/** Types that put a site online; unpublishing stays allowed so existing sites can come down. */
const PUBLISHING_TYPES = new Set<DeploymentType>([DeploymentType.PREVIEW, DeploymentType.CUSTOM]);

/** Refuses to put anything online while publishing is switched off (V1 is design only). */
export function assertPublishingEnabled(type?: DeploymentType): void {
    if (type && !PUBLISHING_TYPES.has(type)) return;
    if (!isPublishingEnabled()) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Publishing is not available yet' });
    }
}
