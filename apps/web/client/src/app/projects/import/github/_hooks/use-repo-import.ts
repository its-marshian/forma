'use client';

import { api as clientApi } from '@/trpc/client';
import { api } from '@/trpc/react';
import { Routes } from '@/utils/constants';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { GitHubRepository } from '@onlook/github';

export const useRepositoryImport = () => {
    const router = useRouter();
    const [isImporting, setIsImporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { data: user } = api.user.get.useQuery();

    const importRepository = async (selectedRepo: GitHubRepository, appPath = '') => {
        if (!user?.id) {
            setError('No user found');
            return;
        }

        if (!selectedRepo) {
            setError('No repository selected');
            return;
        }

        setIsImporting(true);
        setError(null);

        try {
            const imported = await clientApi.github.importRepo.mutate({
                owner: selectedRepo.owner.login,
                repo: selectedRepo.name,
                appPath,
            });

            const project = await clientApi.project.create.mutate({
                project: {
                    name: imported.name || 'New project',
                    description: imported.description || 'Imported from GitHub',
                },
                userId: user.id,
                sandboxId: imported.sandboxId,
                sandboxUrl: imported.previewUrl,
                mobileApp: imported.mobileApp,
            });

            if (!project) {
                throw new Error('Failed to create project');
            }

            // Link the project to its repository, so Export can push changes back. The project
            // already works without it, so a failure here doesn't stop the import.
            try {
                const [branch] = await clientApi.branch.getByProjectId.query({ projectId: project.id, onlyDefault: true });
                if (branch) {
                    await clientApi.github.linkRepo.mutate({
                        branchId: branch.id,
                        owner: imported.owner,
                        repo: imported.repo,
                        branch: imported.branch,
                    });
                }
            } catch (linkError) {
                console.error('Could not link the imported repository', linkError);
            }

            router.push(`${Routes.PROJECT}/${project.id}`);
        } catch (error) {
            const errorMessage =
                error instanceof Error ? error.message : 'Failed to import repository';
            setError(errorMessage);
            console.error('Error importing repository:', error);
        } finally {
            setIsImporting(false);
        }
    };

    const clearError = () => {
        setError(null);
    };

    return {
        isImporting,
        error,
        importRepository,
        clearError,
    };
};