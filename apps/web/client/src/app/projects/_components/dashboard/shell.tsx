'use client';

import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import { Suspense, type ReactNode } from 'react';
import { DashboardSidebar } from './sidebar';
import { StarredProvider } from './starred-context';

/** Dashboard frame: sidebar on the left, the current page on the right. */
export function DashboardShell({ children }: { children: ReactNode }) {
    return (
        <StarredProvider>
            <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground-primary">
                {/* The sidebar reads the search params; without a boundary its ids differ between server and client. */}
                <Suspense fallback={<div className="h-full w-60 shrink-0 border-r border-border bg-background-secondary" />}>
                    <DashboardSidebar />
                </Suspense>
                <main className="flex min-w-0 flex-1">{children}</main>
            </div>
            <SubscriptionModal />
            <NonProjectSettingsModal />
        </StarredProvider>
    );
}
