import { marketingMetadata } from '../../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/features/builder',
    title: 'Visual Builder',
    description:
        'Edit your site visually: click to select, type on the page, drag sections into place. Every change is saved as real React code.',
    keywords: [
        'visual website builder',
        'visual React editor',
        'drag and drop website builder',
    ],
});

export default function BuilderFeaturesLayout({ children }: { children: React.ReactNode }) {
    return children;
}
