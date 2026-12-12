'use client';

import { transKeys } from '@/i18n/keys';
import { Button } from '@onlook/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@onlook/ui/dialog';
import { useTranslations } from 'next-intl';

interface SubscriptionCancelModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirmCancel: () => void;
}

export const SubscriptionCancelModal = ({ open, onOpenChange, onConfirmCancel }: SubscriptionCancelModalProps) => {
    const t = useTranslations();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{t(transKeys.settingsModal.subscription.cancelTitle)}</DialogTitle>
                    <DialogDescription className="pt-2">
                        {t(transKeys.settingsModal.subscription.cancelDescription)}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        className="order-2 sm:order-1"
                    >
                        {t(transKeys.settingsModal.subscription.keep)}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={onConfirmCancel}
                        className="order-1 sm:order-2 text-red-200 hover:text-red-100 hover:bg-red-500/10 border-red-200 hover:border-red-100"
                    >
                        {t(transKeys.settingsModal.subscription.cancelTitle)}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};