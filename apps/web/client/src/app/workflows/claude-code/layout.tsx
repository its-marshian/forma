import { marketingMetadata } from '../../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/workflows/claude-code',
    title: 'A Visual Canvas for Claude Code Projects',
    description:
        'Build with Claude Code, then open the same Next.js project in Lathe to see it and refine the design visually.',
    keywords: [
        'Claude Code',
        'visual canvas',
        'Claude Code designers',
    ],
});

export default function ClaudeCodeLayout({ children }: { children: React.ReactNode }) {
    return children;
}
