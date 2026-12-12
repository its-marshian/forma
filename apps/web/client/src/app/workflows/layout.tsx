import { marketingMetadata } from '../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/workflows',
    title: 'Workflows',
    description:
        'Use Lathe alongside the AI coding tools you already use, and add a visual canvas to your workflow.',
    keywords: [
        'AI coding workflow',
        'visual canvas for AI coding',
    ],
});

export default function WorkflowsLayout({ children }: { children: React.ReactNode }) {
    return children;
}
