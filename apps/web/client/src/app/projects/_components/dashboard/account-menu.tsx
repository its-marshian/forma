'use client';

import { useStateManager } from '@/components/store/state';
import { SettingsTabValue } from '@/components/ui/settings-modal/helpers';
import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { Routes } from '@/utils/constants';
import { createClient } from '@/utils/supabase/client';
import { openFeedbackWidget, resetTelemetry } from '@/utils/telemetry';
import { Avatar, AvatarFallback, AvatarImage } from '@onlook/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@onlook/ui/dropdown-menu';
import { ProductType } from '@onlook/stripe';
import { getInitials } from '@onlook/utility';
import { ChevronDown, LogOut, MessageSquare, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

/** Account switcher at the top of the sidebar: avatar, name, plan badge and account actions. */
export function AccountMenu() {
    const t = useTranslations();
    const { data: subscription } = api.subscription.get.useQuery();
    const isPro = subscription?.product.type === ProductType.PRO;
    const router = useRouter();
    const stateManager = useStateManager();
    const { data: user } = api.user.get.useQuery();
    const name = user?.displayName || user?.firstName || user?.email || '';
    const initials = getInitials(name);

    const openSettings = () => {
        stateManager.settingsTab = SettingsTabValue.PREFERENCES;
        stateManager.isSettingsModalOpen = true;
    };

    const signOut = async () => {
        void resetTelemetry();
        await createClient().auth.signOut();
        router.push(Routes.LOGIN);
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-background-hover transition-colors">
                    <Avatar className="h-6 w-6 shrink-0">
                        {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={initials} />}
                        <AvatarFallback className="bg-straw-400 text-straw-950 text-[10px] font-semibold">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    <span className="truncate text-mini font-medium text-foreground-primary">{name}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-foreground-tertiary" />
                    {isPro && (
                        <span className="ml-auto shrink-0 rounded-sm border border-straw-400/40 px-1.5 py-0.5 text-micro font-medium text-foreground-brand">
                            {t(transKeys.pricing.plans.pro.name)}
                        </span>
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
                <div className="px-2 py-1.5">
                    <p className="truncate text-small-plus">{name}</p>
                    <p className="truncate text-mini text-foreground-secondary">{user?.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={openSettings}>
                    <Settings className="mr-2 h-4 w-4" />
                    {t(transKeys.dashboard.account.settings)}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void openFeedbackWidget()}>
                    <MessageSquare className="mr-2 h-4 w-4" />
                    {t(transKeys.dashboard.account.feedback)}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void signOut()}>
                    <LogOut className="mr-2 h-4 w-4" />
                    {t(transKeys.dashboard.account.signOut)}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
