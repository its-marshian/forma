import { marketingMetadata } from '../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/about',
    title: 'About',
    description:
        'Why we are building Lathe: anyone should be able to design and build a real website, and own the code behind it.',
    keywords: [
        'about Lathe',
        'Lathe website builder',
    ],
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
    return children;
}
