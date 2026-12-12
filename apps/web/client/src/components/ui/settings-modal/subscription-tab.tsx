'use client';

import { useStateManager } from '@/components/store/state';
import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { ScheduledSubscriptionAction } from '@onlook/stripe';
import { Button } from '@onlook/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@onlook/ui/dropdown-menu';
import { Icons } from '@onlook/ui/icons';
import { Separator } from '@onlook/ui/separator';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useSubscription } from '../pricing-modal/use-subscription';
import { SubscriptionCancelModal } from './subscription-cancel-modal';

export const SubscriptionTab = observer(() => {
    const t = useTranslations();
    const stateManager = useStateManager();
    const { subscription, isPro } = useSubscription();
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [isManageDropdownOpen, setIsManageDropdownOpen] = useState(false);
    const [isLoadingPortal, setIsLoadingPortal] = useState(false);

    const manageSubscriptionMutation = api.subscription.manageSubscription.useMutation({
        onSuccess: (session) => {
            if (session?.url) {
                window.open(session.url, '_blank');
            }
        },
        onError: (error) => {
            console.error('Failed to create portal session:', error);
            toast.error(t(transKeys.settingsModal.subscription.portalFailed));
        },
        onSettled: () => {
            setIsLoadingPortal(false);
        }
    });

    const handleUpgradePlan = () => {
        stateManager.isSubscriptionModalOpen = true;
        stateManager.isSettingsModalOpen = false;
        setIsManageDropdownOpen(false);
    };

    const handleCancelSubscription = () => {
        setShowCancelModal(true);
        setIsManageDropdownOpen(false);
    };

    const handleConfirmCancel = async () => {
        // Cancellation logic will be implemented later
        setShowCancelModal(false);
        setIsLoadingPortal(true);
        await manageSubscriptionMutation.mutateAsync();
    };

    const handleManageBilling = async () => {
        if (isPro && subscription) {
            setIsLoadingPortal(true);
            await manageSubscriptionMutation.mutateAsync();
        }
    };

    return (
        <div className="flex flex-col p-8">
            {/* Subscription Section */}
            <div className="space-y-6">
                <div>
                    <h2 className="text-title3 mb-2">{t(transKeys.settingsModal.subscription.title)}</h2>
                    <p className="text-muted-foreground text-small">
                        {t(transKeys.settingsModal.subscription.description)}
                    </p>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between py-4">
                        <div className="space-y-1">
                            <p className="text-regular-plus font-medium">{t(transKeys.settingsModal.subscription.currentPlan)}</p>
                            <p className="text-small text-muted-foreground">
                                {isPro ? (
                                    subscription?.scheduledChange?.scheduledAction === ScheduledSubscriptionAction.CANCELLATION ? (
                                        t(transKeys.settingsModal.subscription.proCancelling, { date: subscription.scheduledChange.scheduledChangeAt.toLocaleDateString() })
                                    ) : (
                                        subscription?.price?.monthlyMessageLimit
                                            ? t(transKeys.settingsModal.subscription.proMessages, { count: subscription.price.monthlyMessageLimit })
                                            : t(transKeys.settingsModal.subscription.proUnlimited)
                                    )
                                ) : (
                                    t(transKeys.settingsModal.subscription.onFree)
                                )}
                            </p>
                        </div>
                        <DropdownMenu open={isManageDropdownOpen} onOpenChange={setIsManageDropdownOpen}>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm">
                                    {t(transKeys.settingsModal.subscription.manage)}
                                    <Icons.ChevronDown className="ml-1 h-3 w-3" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                                {!isPro && (
                                    <DropdownMenuItem
                                        onClick={handleUpgradePlan}
                                        className="cursor-pointer"
                                    >
                                        <Icons.Sparkles className="mr-2 h-4 w-4" />
                                        {t(transKeys.settingsModal.subscription.upgrade)}
                                    </DropdownMenuItem>
                                )}
                                {isPro && subscription?.scheduledChange?.scheduledAction !== ScheduledSubscriptionAction.CANCELLATION && (
                                    <DropdownMenuItem
                                        onClick={handleUpgradePlan}
                                        className="cursor-pointer"
                                    >
                                        <Icons.Sparkles className="mr-2 h-4 w-4" />
                                        {t(transKeys.settingsModal.subscription.change)}
                                    </DropdownMenuItem>
                                )}
                                {isPro && (
                                    <DropdownMenuItem
                                        onClick={() => {
                                            subscription?.scheduledChange?.scheduledAction === ScheduledSubscriptionAction.CANCELLATION ? handleManageBilling() : handleCancelSubscription();
                                        }}
                                        disabled={isLoadingPortal}
                                        className="cursor-pointer text-red-200 hover:text-red-100 group"
                                    >
                                        <Icons.CrossS className="mr-2 h-4 w-4 text-red-200 group-hover:text-red-100" />
                                        {subscription?.scheduledChange?.scheduledAction === ScheduledSubscriptionAction.CANCELLATION ? t(transKeys.settingsModal.subscription.reactivate) : t(transKeys.settingsModal.subscription.cancel)}
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>

                    <Separator />

                    {/* Payment Section */}
                    <div className="flex items-center justify-between py-4">
                        <div className="space-y-1">
                            <p className="text-regular-plus font-medium">{t(transKeys.settingsModal.subscription.payment)}</p>
                            <p className="text-small text-muted-foreground">
                                {t(transKeys.settingsModal.subscription.paymentDescription)}
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleManageBilling}
                            disabled={isLoadingPortal || !isPro}
                        >
                            {isLoadingPortal ? t(transKeys.settingsModal.subscription.opening) : t(transKeys.settingsModal.subscription.manage)}
                        </Button>
                    </div>
                </div>
            </div>
            <SubscriptionCancelModal
                open={showCancelModal}
                onOpenChange={setShowCancelModal}
                onConfirmCancel={handleConfirmCancel}
            />
        </div>
    );
});
