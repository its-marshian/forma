'use client';

import { transKeys } from '@/i18n/keys';
import { api } from '@/trpc/react';
import { Routes } from '@/utils/constants';
import { createClient } from '@/utils/supabase/client';
import { Button } from '@onlook/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@onlook/ui/dialog';
import { Input } from '@onlook/ui/input';
import { Label } from '@onlook/ui/label';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export const UserDeleteSection = observer(() => {
    const t = useTranslations();
    const router = useRouter();
    const { data: user } = api.user.get.useQuery();
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteEmail, setDeleteEmail] = useState('');
    const [deleteConfirmText, setDeleteConfirmText] = useState('');
    const [showFinalDeleteConfirm, setShowFinalDeleteConfirm] = useState(false);
    const { mutateAsync: deleteUser } = api.user.delete.useMutation();

    const handleDeleteAccount = () => {
        setShowDeleteModal(true);
    };

    const handleDeleteConfirm = () => {
        setShowDeleteModal(false);
        setShowFinalDeleteConfirm(true);
    };

    const handleFinalDeleteAccount = async () => {
        try {
            await deleteUser();
            await handleDeleteSuccess();
        } catch (error) {
            toast.error(t(transKeys.settingsModal.account.deleteFailed));
            console.error('Failed to delete account', error);
        }
    };

    const handleDeleteSuccess = async () => {
        toast.success(t(transKeys.settingsModal.account.deleted));

        // Reset form
        setShowFinalDeleteConfirm(false);
        setDeleteEmail('');
        setDeleteConfirmText('');

        // Sign out
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push(Routes.LOGIN);
    };

    const canProceedWithDelete = deleteEmail === user?.email && deleteConfirmText === 'DELETE';

    return (
        <>
            {/* Delete Account Section */}
            <div className="flex items-center justify-between py-4">
                <div className="space-y-1">
                    <p className="text-regular-plus font-medium">{t(transKeys.settingsModal.account.deleteTitle)}</p>
                    <p className="text-small text-muted-foreground">
                        {t(transKeys.settingsModal.account.deleteDescription)}
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeleteAccount}
                    className="text-red-200 hover:text-red-100 border-red-200 hover:border-red-100 hover:bg-red-500/10"
                >
                    {t(transKeys.common.delete)}
                </Button>
            </div>

            {/* Delete Account Confirmation Modal */}
            <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{t(transKeys.settingsModal.account.confirmTitle)}</DialogTitle>
                        <DialogDescription asChild className="pt-2">
                            <div className="space-y-2">
                                <p>{t(transKeys.settingsModal.account.willIntro)}</p>
                                <div className="space-y-1 text-sm">
                                    <div className="flex items-start gap-2">
                                        <span className="mt-0.5">•</span>
                                        <span>{t(transKeys.settingsModal.account.will1)}</span>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="mt-0.5">•</span>
                                        <span>{t(transKeys.settingsModal.account.will2)}</span>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="mt-0.5">•</span>
                                        <span>{t(transKeys.settingsModal.account.will3)}</span>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="mt-0.5">•</span>
                                        <span>{t(transKeys.settingsModal.account.will4)}</span>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="mt-0.5">•</span>
                                        <span>{t(transKeys.settingsModal.account.will5)}</span>
                                    </div>
                                    <div className="flex items-start gap-2">
                                        <span className="mt-0.5">•</span>
                                        <span>{t(transKeys.settingsModal.account.will6)}</span>
                                    </div>
                                </div>
                            </div>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="delete-email">{t(transKeys.settingsModal.account.typeEmail)}</Label>
                            <Input
                                id="delete-email"
                                type="email"
                                value={deleteEmail}
                                onChange={(e) => setDeleteEmail(e.target.value)}
                                placeholder={user?.email || ''}
                                className="w-full"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="delete-confirm">{t(transKeys.settingsModal.account.typeWord, { word: 'DELETE' })}</Label>
                            <Input
                                id="delete-confirm"
                                value={deleteConfirmText}
                                onChange={(e) => setDeleteConfirmText(e.target.value)}
                                placeholder="DELETE"
                                className="w-full"
                            />
                        </div>
                    </div>
                    <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowDeleteModal(false);
                                setDeleteEmail('');
                                setDeleteConfirmText('');
                            }}
                            className="order-2 sm:order-1"
                        >
                            {t(transKeys.common.cancel)}
                        </Button>
                        <Button
                            onClick={handleDeleteConfirm}
                            disabled={!canProceedWithDelete}
                            className="order-1 sm:order-2 bg-red-600 hover:bg-red-700 text-white disabled:bg-gray-300 disabled:text-gray-500"
                        >
                            {canProceedWithDelete ? t(transKeys.settingsModal.account.deleteTitle) : t(transKeys.settingsModal.account.locked)}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Final Delete Confirmation Modal */}
            <Dialog open={showFinalDeleteConfirm} onOpenChange={setShowFinalDeleteConfirm}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t(transKeys.settingsModal.account.finalTitle)}</DialogTitle>
                        <DialogDescription className="pt-2">
                            {t(transKeys.settingsModal.account.finalDescription)}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex-col sm:flex-row gap-3 sm:gap-2">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowFinalDeleteConfirm(false);
                                setDeleteEmail('');
                                setDeleteConfirmText('');
                            }}
                            className="order-2 sm:order-1"
                        >
                            {t(transKeys.common.cancel)}
                        </Button>
                        <Button
                            onClick={handleFinalDeleteAccount}
                            className="order-1 sm:order-2 bg-red-600 hover:bg-red-700 text-white"
                        >
                            {t(transKeys.settingsModal.account.finalConfirm)}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
});