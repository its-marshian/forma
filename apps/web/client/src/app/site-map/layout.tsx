import { marketingMetadata } from '../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/site-map',
    title: 'Sitemap',
    description:
        'Every page on the Lathe website.',
});

export default function SitemapLayout({ children }: { children: React.ReactNode }) {
    return children;
}
