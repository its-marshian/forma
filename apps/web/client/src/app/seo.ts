import { SITE_URL } from '@/utils/constants';

export const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Lathe",
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/brand/lathe-icon-512.png`,
};

export const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
        {
            "@type": "Question",
            name: "What can I make with Lathe?",
            acceptedAnswer: {
                "@type": "Answer",
                text: "Websites for a business, club or project: describe what you need and Lathe builds it, then you change anything by clicking on it or asking the AI.",
            },
        },
        {
            "@type": "Question",
            name: "Do I need to know how to code?",
            acceptedAnswer: {
                "@type": "Answer",
                text: "No. You edit your site by clicking on it or asking for changes in plain words. Under the hood every change is real Next.js and React code, which developers can open and edit too.",
            },
        },
        {
            "@type": "Question",
            name: "Who owns the code I make with Lathe?",
            acceptedAnswer: {
                "@type": "Answer",
                text: "You do. You can download it at any time and host it wherever you like.",
            },
        },
    ],
};
