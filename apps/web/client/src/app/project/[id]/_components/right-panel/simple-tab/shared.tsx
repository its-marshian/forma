import type { EditorEngine } from '@/components/store/editor/engine';
import { RightPanelTab } from '@/components/store/editor/state';
import { ChatType } from '@onlook/models';
import { cn } from '@onlook/ui/utils';
import type { ReactNode } from 'react';

export function Group({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="space-y-2 border-b border-border px-3 py-3">
            <h4 className="text-micro font-semibold uppercase tracking-wide text-foreground-tertiary">{title}</h4>
            {children}
        </div>
    );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="space-y-1.5">
            <p className="text-mini text-foreground-secondary">{label}</p>
            {children}
        </div>
    );
}

export function Segmented<T extends string>({
    options,
    active,
    onPick,
}: {
    options: { id: T; label: ReactNode; title?: string }[];
    active: T | null;
    onPick: (id: T) => void;
}) {
    return (
        <div className="flex gap-1 rounded-lg border border-border bg-background-secondary p-0.5">
            {options.map((option) => (
                <button
                    key={option.id}
                    type="button"
                    title={option.title}
                    aria-pressed={active === option.id}
                    onClick={() => onPick(option.id)}
                    className={cn(
                        'flex h-7 flex-1 items-center justify-center rounded-md px-1.5 text-micro font-medium transition-colors',
                        active === option.id
                            ? 'bg-background-active text-foreground-primary'
                            : 'text-foreground-tertiary hover:text-foreground-primary',
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

/** Hands a change the panel cannot make safely to the AI, about the selected element. */
export async function askAi(editorEngine: EditorEngine, prompt: string): Promise<void> {
    editorEngine.state.rightPanelTab = RightPanelTab.CHAT;
    await editorEngine.chat.sendMessage(prompt, ChatType.EDIT);
}
