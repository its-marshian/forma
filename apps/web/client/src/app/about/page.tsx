import { WebsiteLayout } from '@/app/_components/website-layout';
import { GET_STARTED_ROUTE } from '@/utils/constants';
import { CTASection } from '../_components/landing-page/cta-section';

const BELIEFS = [
    {
        title: 'Anyone can build',
        body: 'You should not need to know code, or hire a designer and a developer, to get a website you are proud of. Describe it, click on it, change it.',
    },
    {
        title: 'Design is the product',
        body: 'What you see on the canvas is the real site, not a picture of it. There is no handoff and nothing to rebuild.',
    },
    {
        title: 'You own your work',
        body: 'Every change is saved as standard Next.js and React code. Download it at any time and take it anywhere.',
    },
    {
        title: 'Safe to experiment',
        body: 'Every AI change can be undone in one click, and any earlier version is one step away in History.',
    },
];

/** Lathe's about page. Company facts (team, location, history) go here once they are public. */
export default function AboutPage() {
    return (
        <WebsiteLayout showFooter={true}>
            <main className="w-full max-w-6xl mx-auto px-4 md:px-8 py-32 flex flex-col gap-24">
                <section className="max-w-3xl">
                    <h1 className="text-foreground-primary text-5xl md:text-6xl leading-[1.1] font-display font-medium mb-8 text-balance">
                        Design it. Build it. It&apos;s already code.
                    </h1>
                    <p className="text-foreground-secondary text-lg text-balance mb-6">
                        Today a website is designed in one tool and then rebuilt by developers in another. The design
                        and the real site drift apart, and every page is made twice.
                    </p>
                    <p className="text-foreground-secondary text-lg text-balance">
                        Lathe removes that gap. You build by describing what you want or by editing on the page, and
                        every change is real code from the start. What you see is what ships.
                    </p>
                </section>

                <section>
                    <h2 className="text-foreground-primary text-3xl md:text-4xl font-display font-medium mb-12">What we believe</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-12">
                        {BELIEFS.map((belief) => (
                            <div key={belief.title}>
                                <h3 className="text-foreground-primary text-regular-plus mb-2">{belief.title}</h3>
                                <p className="text-foreground-secondary text-regular text-balance">{belief.body}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="max-w-3xl">
                    <h2 className="text-foreground-primary text-3xl md:text-4xl font-display font-medium mb-6">Built on open source</h2>
                    <p className="text-foreground-secondary text-lg text-balance">
                        Lathe started from Onlook, an open-source visual editor for React released under the Apache
                        2.0 licence, and has been substantially changed since. We are grateful to its authors and
                        contributors.
                    </p>
                </section>
            </main>
            <CTASection href={GET_STARTED_ROUTE} />
        </WebsiteLayout>
    );
}
