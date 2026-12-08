import { marketingMetadata } from '../../_components/marketing-metadata';

export const metadata = marketingMetadata({
    path: '/features/prototype',
    title: 'Prototypes That Are Real Code',
    description:
        'Turn an idea into a working prototype in minutes. Because it is real Next.js and React code, the prototype can become the product.',
    keywords: [
        'AI prototype generator',
        'React prototype',
        'rapid prototyping',
    ],
});

export default function PrototypeFeaturesLayout({ children }: { children: React.ReactNode }) {
    return children;
}
