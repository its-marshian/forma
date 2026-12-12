import { env } from '@/env';

/**
 * Lathe hosting sites (publish, preview addresses, custom domains). V1 is design only, so this is
 * off unless NEXT_PUBLIC_FEATURE_PUBLISHING is "true"; code export (download, GitHub) stays on.
 */
export const isPublishingEnabled = (): boolean => env.NEXT_PUBLIC_FEATURE_PUBLISHING;
