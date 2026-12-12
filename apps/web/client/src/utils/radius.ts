/**
 * Fully rounded corners. Tailwind's rounded-full computes to an enormous radius (calc(infinity *
 * 1px), shown by browsers as 33554400px or similar), which reads as nonsense in a number field.
 * Any radius at least this big looks the same, so the editor shows and matches it as 9999.
 */
export const FULL_RADIUS = 9999;

/** The radius to show in a number field, in px (undefined when there is none to read). */
export function displayRadius(computed: unknown): number | undefined {
    const value = parseFloat(String(computed ?? ''));
    if (Number.isNaN(value)) return undefined;
    return value >= FULL_RADIUS ? FULL_RADIUS : value;
}

/** The computed radius as a preset value: "9999px" for anything fully rounded. */
export function radiusPresetValue(computed: string | undefined): string | undefined {
    const value = displayRadius(computed);
    return value === FULL_RADIUS ? `${FULL_RADIUS}px` : computed;
}
