"use client";

import { transKeys } from '@/i18n/keys';
import { useTranslations } from 'next-intl';
import { useAuthContext } from '@/app/auth/auth-context';
import { api } from '@/trpc/react';
import { LocalForageKeys, Routes } from '@/utils/constants';
import type { Project, User } from '@onlook/models';
import { Button } from '@onlook/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from '@onlook/ui/dropdown-menu';
import { Icons } from '@onlook/ui/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import localforage from 'localforage';
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { LazyImage } from "./lazy-image";

interface TemplateModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description: string;
    image: string | null;
    isNew?: boolean;
    isStarred?: boolean;
    onToggleStar?: () => void;
    templateProject: Project;
    onUnmarkTemplate?: () => void;
    user?: User | null;
}

export function TemplateModal({
    isOpen,
    onClose,
    title,
    description,
    image,
    isNew = false,
    isStarred = false,
    onToggleStar,
    templateProject,
    onUnmarkTemplate,
    user,
}: TemplateModalProps) {
    const utils = api.useUtils();
    const { mutateAsync: forkTemplate } = api.project.fork.useMutation();
    const { data: branches } = api.branch.getByProjectId.useQuery({ projectId: templateProject.id, onlyDefault: true });
    const { setIsAuthModalOpen } = useAuthContext();
    const [isCreatingProject, setIsCreatingProject] = useState(false);
    const t = useTranslations();
    const router = useRouter();

    const handleUseTemplate = async () => {
        if (!user?.id) {
            await localforage.setItem(LocalForageKeys.RETURN_URL, window.location.pathname);
            setIsAuthModalOpen(true);
            return;
        }

        if (!templateProject) {
            toast.error(t(transKeys.projects.templates.unavailable));
            return;
        }

        setIsCreatingProject(true);
        try {
            const newProject = await forkTemplate({
                projectId: templateProject.id,
            });

            if (newProject) {
                toast.success(t(transKeys.projects.templates.createdFrom, { title }));
                onClose();
                router.push(`${Routes.PROJECT}/${newProject.id}`);
            }
        } catch (error) {
            console.error('Error creating project from template:', error);
            const errorMessage = error instanceof Error ? error.message : String(error);

            if (errorMessage.includes('502') || errorMessage.includes('sandbox')) {
                toast.error(t(transKeys.errors.sandboxBusy), {
                    description: t(transKeys.errors.sandboxBusyDescription),
                });
            } else {
                toast.error(t(transKeys.projects.templates.createFailed), {
                    description: errorMessage,
                });
            }
        } finally {
            setIsCreatingProject(false);
        }
    };

    const handlePreviewTemplate = async () => {
        if (!branches || branches.length === 0 || !branches[0]?.sandbox.id) {
            toast.error(t(transKeys.projects.templates.noBranches));
            return;
        }
        // Open the tab synchronously so popup blockers allow it, then point it at the preview.
        const tab = window.open('', '_blank');
        try {
            const sandboxUrl = await utils.sandbox.previewUrl.fetch({ sandboxId: branches[0].sandbox.id, port: 3000 });
            if (tab) {
                tab.location.href = sandboxUrl;
            } else {
                window.open(sandboxUrl, '_blank');
            }
        } catch {
            tab?.close();
            toast.error(t(transKeys.projects.templates.previewFailed));
        }
    }

    const handleEditTemplate = () => {
        router.push(`${Routes.PROJECT}/${templateProject.id}`);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                >
                    <motion.div
                        className="bg-background border border-border rounded-2xl max-w-4xl w-full max-h-[80vh] flex relative shadow-2xl"
                        initial={{ scale: 0.95 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0.95 }}
                        transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Button aria-label={t(transKeys.common.close)}
                            onClick={onClose}
                            variant="ghost"
                            size="sm"
                            className="absolute top-4 right-4 z-10 p-2 rounded-full bg-background/20 hover:bg-secondary transition-colors"
                        >
                            <Icons.CrossS className="w-4 h-4" />
                        </Button>

                        <div className="w-1/2 bg-secondary relative rounded-l-2xl overflow-hidden">
                            <LazyImage
                                src={image}
                                alt={t(transKeys.projects.templates.previewAlt, { title })}
                                className="w-full h-full object-cover"
                            />

                            {isNew && (
                                <div className="absolute top-4 left-4 bg-blue-600 text-white text-xs px-2 py-1 rounded-full font-medium">
                                    {t(transKeys.common.new)}
                                </div>
                            )}
                        </div>

                        <div className="w-1/2 p-8 flex flex-col overflow-visible min-h-80">
                            <h2 className="text-2xl font-semibold text-foreground mb-4">
                                {title}
                            </h2>

                            <p className="text-foreground-secondary text-base leading-relaxed mb-8 flex-1">
                                {description}
                            </p>

                            <div className="flex items-center gap-3 overflow-visible">
                                <Button
                                    className="flex-1"
                                    size="lg"
                                    onClick={handleUseTemplate}
                                    disabled={isCreatingProject}
                                >
                                    {isCreatingProject ? (
                                        <div className="flex items-center gap-2">
                                            <Icons.LoadingSpinner className="w-4 h-4 animate-spin" />
                                            {t(transKeys.common.creating)}
                                        </div>
                                    ) : (
                                        t(transKeys.projects.templates.use)
                                    )}
                                </Button>

                                {onToggleStar && (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="outline"
                                                size="lg"
                                                onClick={onToggleStar}
                                                aria-label={isStarred ? t(transKeys.projects.templates.unfavorite) : t(transKeys.projects.templates.favorite)}
                                            >
                                                {isStarred ? (
                                                    <Icons.BookmarkFilled
                                                        className="w-5 h-5 text-white"
                                                    />
                                                ) : (
                                                    <Icons.Bookmark
                                                        className="w-5 h-5 text-foreground-tertiary"
                                                    />
                                                )}
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t(transKeys.projects.templates.markFavorite)}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                )}

                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            aria-label={t(transKeys.projects.templates.options)}
                                        >
                                            <Icons.DotsHorizontal className="w-5 h-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-48">
                                        <DropdownMenuItem onClick={() => void handlePreviewTemplate()}>
                                            <Icons.EyeOpen className="w-4 h-4 mr-3" />
                                            {t(transKeys.projects.templates.preview)}
                                        </DropdownMenuItem>
                                        {/* <DropdownMenuItem>
                                            <Icons.Share className="w-4 h-4 mr-3" />
                                            Share
                                        </DropdownMenuItem>
                                        <DropdownMenuItem>
                                            <Icons.Download className="w-4 h-4 mr-3" />
                                            Download Code
                                        </DropdownMenuItem> */}
                                        <DropdownMenuItem onClick={handleEditTemplate}>
                                            <Icons.Edit className="w-4 h-4 mr-3" />
                                            {t(transKeys.common.edit)}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        {onUnmarkTemplate && (
                                            <DropdownMenuItem
                                                onClick={onUnmarkTemplate}
                                                className="text-foreground-secondary focus:text-foreground"
                                            >
                                                <Icons.CrossL className="w-4 h-4 mr-3" />
                                                {t(transKeys.projects.templates.remove)}
                                            </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
