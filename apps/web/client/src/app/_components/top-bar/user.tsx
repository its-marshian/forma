'use client';

import { CurrentUserAvatar } from '@/components/ui/avatar-dropdown';
import { api } from '@/trpc/react';
import { GET_STARTED_ROUTE, Routes } from '@/utils/constants';
import { Button } from '@onlook/ui/button';
import { Icons } from '@onlook/ui/icons';
import Link from 'next/link';

export const AuthButton = () => {
    const { data: user } = api.user.get.useQuery();
    return (
        <div className="flex items-center gap-2">
            {user ? (
                <>
                    <Button asChild size="sm" className="group h-8 cursor-pointer gap-1.5 px-3">
                        <Link href={Routes.PROJECTS}>
                            Your projects
                            <Icons.ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    </Button>
                    <CurrentUserAvatar className="cursor-pointer transition-opacity hover:opacity-80" />
                </>
            ) : (
                <>
                    <Button variant="ghost" asChild size="sm" className="h-8 cursor-pointer px-3 text-foreground-secondary">
                        <Link href={Routes.LOGIN}>Sign in</Link>
                    </Button>
                    <Button asChild size="sm" className="group h-8 cursor-pointer gap-1.5 px-3">
                        <Link href={GET_STARTED_ROUTE}>
                            Start building
                            <Icons.ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    </Button>
                </>
            )}
        </div>
    );
};
