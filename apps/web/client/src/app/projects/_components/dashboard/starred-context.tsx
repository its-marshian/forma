'use client';

import { api } from '@/trpc/react';
import localforage from 'localforage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

interface StarredContextValue {
    starred: Set<string>;
    isStarred: (projectId: string) => boolean;
    toggleStar: (projectId: string) => void;
}

const StarredContext = createContext<StarredContextValue | null>(null);

/** Starred projects, kept per user in browser storage (no server table yet). */
export function StarredProvider({ children }: { children: ReactNode }) {
    const { data: user } = api.user.get.useQuery();
    const storageKey = user?.id ? `lathe_starred_projects_${user.id}` : null;
    const [starred, setStarred] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (!storageKey) return;
        let cancelled = false;
        void localforage.getItem<string[]>(storageKey).then((saved) => {
            if (!cancelled && Array.isArray(saved)) setStarred(new Set(saved));
        });
        return () => {
            cancelled = true;
        };
    }, [storageKey]);

    const toggleStar = useCallback(
        (projectId: string) => {
            setStarred((current) => {
                const next = new Set(current);
                if (next.has(projectId)) {
                    next.delete(projectId);
                } else {
                    next.add(projectId);
                }
                if (storageKey) void localforage.setItem(storageKey, Array.from(next));
                return next;
            });
        },
        [storageKey],
    );

    const isStarred = useCallback((projectId: string) => starred.has(projectId), [starred]);

    return (
        <StarredContext.Provider value={{ starred, isStarred, toggleStar }}>{children}</StarredContext.Provider>
    );
}

export function useStarred(): StarredContextValue {
    const context = useContext(StarredContext);
    if (!context) throw new Error('useStarred must be used within StarredProvider');
    return context;
}
