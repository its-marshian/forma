'use client';

import { SubscriptionModal } from '@/components/ui/pricing-modal';
import { NonProjectSettingsModal } from '@/components/ui/settings-modal/non-project';
import type { ReactNode } from 'react';
import { DashboardSidebar } from './sidebar';
import { StarredProvider } from './starred-context';

/** Dashboard frame: sidebar on the left, the current page on the right. */
export function DashboardShell({ children }: { children: ReactNode }) {
    return (
        <StarredProvider>
            <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground-primary">
                <DashboardSidebar />
                <main className="flex min-w-0 flex-1">{children}</main>
            </div>
            <SubscriptionModal />
            <NonProjectSettingsModal />
        </StarredProvider>
    );
}
