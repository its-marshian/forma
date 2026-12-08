import { SITE_URL } from '@/utils/constants';
import type { Metadata } from 'next';

/**
 * Search and sharing metadata for a Lathe marketing page. Keep titles and descriptions to what
 * Lathe really does today (plan, Milestone 0).
 */
export function marketingMetadata({
    path,
    title,
    description,
    keywords = [],
}: {
    path: string;
    title: string;
    description: string;
    keywords?: string[];
}): Metadata {
    const url = `${SITE_URL}${path}`;
    const fullTitle = `${title} | Lathe`;
    return {
        title: fullTitle,
        description,
        keywords,
        openGraph: { title: fullTitle, description, type: 'website', url, siteName: 'Lathe' },
        twitter: { card: 'summary_large_image', title: fullTitle, description },
        alternates: { canonical: url },
        robots: { index: true, follow: true },
    };
}
