import { marketingMetadata } from '../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/features',
    title: 'Features',
    description:
        'Everything Lathe does: build a site from a description, edit anything on the page, ask the AI for changes, check it on a phone and publish in one click.',
    keywords: [
        'AI website builder',
        'visual website editor',
        'Next.js website builder',
        'no-code website builder',
    ],
});

export default function FeaturesLayout({ children }: { children: React.ReactNode }) {
    return children;
}
