import { marketingMetadata } from '../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/faq',
    title: 'FAQ',
    description:
        'Answers to common questions about Lathe: building with AI, editing on the page, publishing, domains, pricing and owning your code.',
    keywords: [
        'Lathe FAQ',
        'AI website builder questions',
    ],
});

export default function FAQLayout({ children }: { children: React.ReactNode }) {
    return children;
}
