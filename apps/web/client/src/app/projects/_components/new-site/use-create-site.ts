'use client';

import { api } from '@/trpc/react';
import { trackJourney } from '@/utils/analytics/journey';
import { Routes } from '@/utils/constants';
import { SandboxTemplates, Templates } from '@onlook/constants';
import { CreateRequestContextType, type ImageMessageContext } from '@onlook/models';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/**
 * Create a project from a website brief. The brief is stored as the project's creation request;
 * the editor sends it to the AI the first time the project opens (see `use-start-project`).
 */
export function useCreateSite() {
    const { data: user } = api.user.get.useQuery();
    const { mutateAsync: forkSandbox } = api.sandbox.fork.useMutation();
    const { mutateAsync: createProject } = api.project.create.useMutation();
    const router = useRouter();
    const [isCreating, setIsCreating] = useState(false);

    const createSite = async ({
        name,
        description,
        brief,
        image,
        mobileApp = false,
    }: {
        name: string;
        description: string;
        brief: string;
        image: ImageMessageContext | null;
        /** An Expo app (Expo template, phone screen only) instead of a Next.js site. */
        mobileApp?: boolean;
    }): Promise<boolean> => {
        if (!user?.id) return false;
        setIsCreating(true);
        try {
            const { sandboxId, previewUrl } = await forkSandbox({
                sandbox: SandboxTemplates[mobileApp ? Templates.EXPO : Templates.EMPTY_NEXTJS],
                config: { title: `${mobileApp ? 'Mobile app' : 'Website'} - ${user.id}`, tags: ['brief', user.id] },
            });
            const project = await createProject({
                project: { name, description, tags: ['brief'] },
                userId: user.id,
                sandboxId,
                sandboxUrl: previewUrl,
                mobileApp,
                creationData: {
                    context: [
                        { type: CreateRequestContextType.PROMPT, content: brief },
                        ...(image
                            ? [
                                  {
                                      type: CreateRequestContextType.IMAGE as const,
                                      content: image.content,
                                      mimeType: image.mimeType,
                                  },
                              ]
                            : []),
                    ],
                },
            });
            // No brief text: only its shape, so nothing personal leaves the browser.
            trackJourney('brief_submitted', { briefLength: brief.length, hasImage: !!image });
            router.push(`${Routes.PROJECT}/${project.id}`);
            return true;
        } catch (error) {
            console.error('Failed to create website', error);
            setIsCreating(false);
            return false;
        }
    };

    return { createSite, isCreating, isSignedIn: !!user?.id };
}
