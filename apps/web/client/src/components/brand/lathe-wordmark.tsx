import { cn } from '@onlook/ui/utils';
import { useId } from 'react';

/**
 * The Lathe lockup from the brand sheet: the mark, then the wordmark. White letters follow the text
 * colour (so they are dark on light screens) and the A keeps its gradient. Sized by font size
 * (`text-*` in `className`).
 */
export function LatheWordmark({ className }: { className?: string }) {
    const gradient = useId();
    return (
        <span
            className={cn(
                'inline-flex items-center text-base leading-none text-foreground-primary',
                className,
            )}
        >
            {/* The viewBox is in the brand sheet's pixels. */}
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="356 189 1004 190"
                fill="currentColor"
                className="h-[1.6em] w-auto flex-shrink-0"
                role="img"
                aria-label="Lathe"
            >
                <defs>
                    <linearGradient
                        id={gradient}
                        x1="171"
                        y1="0"
                        x2="330"
                        y2="0"
                        gradientUnits="userSpaceOnUse"
                    >
                        <stop offset="0" stopColor="#f2873a" />
                        <stop offset="0.36" stopColor="#f9b544" />
                        <stop offset="0.5" stopColor="#fbbb4a" />
                        <stop offset="0.6" stopColor="#f59a52" />
                        <stop offset="0.7" stopColor="#c75792" />
                        <stop offset="0.82" stopColor="#6928e8" />
                        <stop offset="1" stopColor="#332cf8" />
                    </linearGradient>
                </defs>
                <image href="/brand/lathe-mark.svg" x="352" y="165" width="236" height="236" />
                <g transform="translate(631 207)">
                    <path d="M37 48H59V120H133V138H37Z" />
                    <path
                        fill={`url(#${gradient})`}
                        d="M171 138L241 52Q245 48 250 48Q256 48 260 52L330 138H300L250 77L200 138Z"
                    />
                    <path d="M350 48H445V66H408V138H387V66H350Z" />
                    <path d="M493 48H514V84H571V48H592V138H571V102H514V138H493Z" />
                    <path d="M645 48H729V66H666V84H726V102H666V120H729V138H645Z" />
                </g>
            </svg>
        </span>
    );
}
