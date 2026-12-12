import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * The type scale in `tailwind.config.ts` (`text-mini`, `text-small-plus`, …). tailwind-merge doesn't
 * know these names, so without this it treats `text-mini` as a colour and drops it whenever a
 * colour such as `text-foreground-primary` follows, leaving the text at 16px.
 */
const FONT_SIZES = [
    'title1',
    'title2',
    'title3',
    'large',
    'large-plus',
    'regular',
    'regular-plus',
    'small',
    'small-plus',
    'mini',
    'mini-plus',
    'micro',
    'micro-plus',
];

const twMerge = extendTailwindMerge({
    extend: { classGroups: { 'font-size': [{ text: FONT_SIZES }] } },
});

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
