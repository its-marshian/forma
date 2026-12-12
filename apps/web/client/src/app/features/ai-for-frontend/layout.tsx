import { marketingMetadata } from '../../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/features/ai-for-frontend',
    title: 'AI for Frontend Development',
    description:
        'Use AI to build and change React interfaces that stay in your own Next.js and Tailwind codebase, with a visual canvas on top.',
    keywords: [
        'AI frontend development',
        'AI React builder',
        'AI Tailwind',
        'visual AI coding',
    ],
});

export default function AiForFrontendLayout({ children }: { children: React.ReactNode }) {
    return children;
}
