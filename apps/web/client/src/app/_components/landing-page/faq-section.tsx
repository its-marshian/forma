import { Routes } from '@/utils/constants';
import { Icons } from '@onlook/ui/icons';
import React from 'react';
import { ButtonLink } from '../button-link';
import { FAQDropdown } from './faq-dropdown';

interface FAQ {
    question: string;
    answer: string | React.ReactNode;
}

interface FAQSectionProps {
    faqs?: FAQ[];
    title?: string;
    buttonText?: string;
    buttonHref?: string;
    className?: string;
}

const defaultFaqs = [
    {
        question: 'What is Lathe?',
        answer: 'Lathe builds a real website from a description of your business. You change anything by clicking on it or asking the AI in plain words, then publish it in one click. Everything you make is real code.',
    },
    {
        question: 'How is Lathe different from website builders?',
        answer: 'Template builders lock your site inside their platform. With Lathe, every change is saved as standard Next.js and React code that you own, so a developer can pick it up later without starting again.',
    },
    {
        question: 'How is Lathe different from AI code generators?',
        answer: 'You don\'t have to read or write code. You see your site as you change it, can click anything to edit it directly, and every AI change can be undone in one click.',
    },
    {
        question: 'Do I need to know how to code?',
        answer: 'No. Lathe is designed for people who have never built a website. Real code runs underneath; you only see it if you turn on Advanced.',
    },
    {
        question: 'Can my team collaborate?',
        answer: 'Yes. Invite people to your project and build it together.',
    },
    {
        question: 'What tech stack does Lathe use?',
        answer: 'Next.js, React and Tailwind CSS. You can also import an existing Next.js and Tailwind project.',
    },
    {
        question: 'How much does Lathe cost?',
        answer: 'Lathe is a paid service. See the pricing page for plans and what each one includes.',
    },
    {
        question: 'Who owns the code?',
        answer: 'You do. Download it at any time, or publish it to your own domain.',
    },
];

export function FAQSection({
    faqs = defaultFaqs,
    title = "Frequently\nasked questions",
    buttonText = "Read our FAQs",
    buttonHref = Routes.FAQ,
    className = ""
}: FAQSectionProps) {
    return (
        <div className={`w-full py-48 px-8 bg-background-onlook/80 ${className}`} id="faq">
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start gap-24 md:gap-12">
                <div className="flex-1 flex flex-col items-start">
                    <h3 className="font-display text-foreground-primary text-4xl md:text-5xl leading-[1.05] font-medium mb-12 mt-4 max-w-3xl text-balance">
                        {title.split('\n').map((line, index) => (
                            <React.Fragment key={index}>
                                {line}
                                {index < title.split('\n').length - 1 && <br />}
                            </React.Fragment>
                        ))}
                    </h3>
                    <ButtonLink href={buttonHref} rightIcon={<Icons.ArrowRight className="w-5 h-5" />}>{buttonText}</ButtonLink>
                </div>
                <div className="flex-1 flex flex-col gap-6">
                    <FAQDropdown faqs={faqs} />
                </div>
            </div>
        </div>
    );
}    
