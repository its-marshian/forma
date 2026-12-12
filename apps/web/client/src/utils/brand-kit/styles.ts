/**
 * Styles: the feel of a site beyond its colours, fonts and corner size. Two sites with the same
 * brand colour still look different if one has hairline borders and no shadows and the other has
 * thick borders and hard shadows. A style is a set of tokens written into the brand kit block:
 * `shadow-brand`, `shadow-brand-lg`, `rounded-button`, `border-(length:--border-brand)`, how fast
 * things move, how heavy headings are and how much room sections get.
 */
export type StyleId = 'clean' | 'soft' | 'editorial' | 'bold' | 'playful';

export const STYLE_IDS: StyleId[] = ['clean', 'soft', 'editorial', 'bold', 'playful'];
export const DEFAULT_STYLE: StyleId = 'clean';

export interface StyleTokens {
    /** Width of card, input and divider borders. */
    border: string;
    /** Resting shadow for cards, and the larger one for menus, modals and highlighted cards. */
    shadow: string;
    shadowLarge: string;
    /** Buttons: follow the site's corners, or are always pills or always square. */
    button: 'brand' | 'pill' | 'square';
    /** Speed and curve of every transition. */
    duration: string;
    easing: string;
    headingWeight: number;
    /** Space between page sections on a phone and on a laptop, in rem. */
    section: [number, number];
}

export const STYLES: Record<StyleId, StyleTokens> = {
    // Tailwind's own defaults: the neutral starting point.
    clean: {
        border: '1px',
        shadow: '0 1px 2px 0 rgb(0 0 0 / 0.06)',
        shadowLarge: '0 10px 25px -5px rgb(0 0 0 / 0.1)',
        button: 'brand',
        duration: '150ms',
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        headingWeight: 700,
        section: [4, 7],
    },
    // Pill buttons, wide diffuse shadows, unhurried motion.
    soft: {
        border: '1px',
        shadow: '0 4px 20px -4px rgb(0 0 0 / 0.12)',
        shadowLarge: '0 24px 48px -12px rgb(0 0 0 / 0.2)',
        button: 'pill',
        duration: '250ms',
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        headingWeight: 600,
        section: [4.5, 8],
    },
    // Hairlines instead of shadows, square buttons, light headings, lots of air.
    editorial: {
        border: '1px',
        shadow: '0 0 #0000',
        shadowLarge: '0 0 #0000',
        button: 'square',
        duration: '300ms',
        easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
        headingWeight: 500,
        section: [5, 9],
    },
    // Thick borders, hard offset shadows, snappy, heavy headings, tighter.
    bold: {
        border: '2px',
        shadow: '4px 4px 0 0 var(--color-ink)',
        shadowLarge: '8px 8px 0 0 var(--color-ink)',
        button: 'square',
        duration: '100ms',
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
        headingWeight: 800,
        section: [3.5, 6],
    },
    // Chunky borders, "pressed button" shadows, a little bounce.
    playful: {
        border: '2px',
        shadow: '0 4px 0 0 var(--color-ink)',
        shadowLarge: '0 8px 0 0 var(--color-ink)',
        button: 'pill',
        duration: '200ms',
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        headingWeight: 700,
        section: [4, 7],
    },
};

export function isStyleId(value: string | undefined): value is StyleId {
    return value !== undefined && value in STYLES;
}
