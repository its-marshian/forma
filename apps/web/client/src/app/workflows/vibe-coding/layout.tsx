import { marketingMetadata } from '../../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/workflows/vibe-coding',
    title: 'Vibe Coding With a Visual Canvas',
    description:
        'Describe what you want, see it built live, and adjust it by clicking on it. Invite your team to build together.',
    keywords: [
        'vibe coding',
        'AI app builder',
        'vibe coding for teams',
    ],
});

export default function VibeCodingLayout({ children }: { children: React.ReactNode }) {
    return children;
}
