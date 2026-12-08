import { Icons } from '@onlook/ui/icons';
import { cn } from '@onlook/ui/utils';

/**
 * Provisional Lathe wordmark: the mark plus "lathe" in the display face. Sized by font size
 * (`text-*` in `className`); replace with the commissioned wordmark (design.md §4).
 */
export function LatheWordmark({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'font-display inline-flex items-center gap-[0.4em] text-base leading-none font-semibold text-foreground-primary',
                className,
            )}
        >
            <Icons.LatheLogo className="h-[1.15em] w-[1.15em] flex-shrink-0" aria-hidden="true" />
            lathe
        </span>
    );
}
