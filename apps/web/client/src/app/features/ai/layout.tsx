import { marketingMetadata } from '../../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/features/ai',
    title: 'AI Website Builder',
    description:
        'Describe what you want and the AI builds it as real Next.js and React code. Every AI change can be undone in one click.',
    keywords: [
        'AI website builder',
        'AI design tool',
        'AI Next.js builder',
        'AI Tailwind editor',
    ],
});

export default function AiFeaturesLayout({ children }: { children: React.ReactNode }) {
    return children;
}
