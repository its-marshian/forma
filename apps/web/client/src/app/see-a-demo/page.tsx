'use client';

import { Routes } from '@/utils/constants';
import { createClient } from '@/utils/supabase/client';
import { openFeedbackWidget, resetTelemetry } from '@/utils/telemetry';
import { SUPPORT_EMAIL } from '@onlook/constants';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import { useRouter } from 'next/navigation';

/** Where `REQUIRE_SUBSCRIPTION` sends signed-in people without a plan. */
export default function DemoOnlyPage() {
    const router = useRouter();

    const handleSignOut = async () => {
        const supabase = createClient();
        void resetTelemetry();
        await supabase.auth.signOut();
        router.push(Routes.HOME);
    };

    return (
        <div className="flex h-screen w-screen items-center justify-center px-6 lg:px-12">
            <button
                aria-label="Open help"
                className="fixed bottom-4 left-4 w-8 h-8 rounded-full flex items-center justify-center text-foreground-tertiary hover:text-foreground-secondary bg-background-secondary hover:bg-background-tertiary transition-colors"
                onClick={() => void openFeedbackWidget()}
            >
                <Icons.QuestionMarkCircled className="w-4 h-4" />
            </button>

            <div className="flex flex-col gap-6 max-w-lg">
                <div className="flex flex-col gap-4">
                    <h1 className="text-4xl font-thin">Choose a plan to keep building</h1>
                    <p className="text-foreground-secondary text-regular text-balance">
                        Your account doesn&apos;t have an active Lathe plan yet. Pick one to open your projects,
                        or write to us if you think this is a mistake.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 mt-4">
                    <Button
                        asChild
                        size="lg"
                        className="bg-foreground-primary text-background-primary hover:bg-foreground-hover"
                    >
                        <a href={Routes.PRICING}>See plans</a>
                    </Button>
                    <Button asChild variant="outline" size="lg">
                        <a href={`mailto:${SUPPORT_EMAIL}`}>Contact us</a>
                    </Button>
                </div>

                <div className="mt-8 pt-8 border-t border-border">
                    <p className="text-sm text-foreground-tertiary">
                        Signed in with the wrong email?{' '}
                        <button onClick={handleSignOut} className="text-foreground-brand hover:underline">
                            Sign out and try a different email
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
}
