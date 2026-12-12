import type { KeyboardEvent } from 'react';

/**
 * `onKeyDown` for a clickable element that isn't a `<button>` (a swatch, a list row, a drop zone):
 * Enter and Space click it, like a real button. Use with `role="button"` and `tabIndex={0}`.
 */
export function clickOnEnterOrSpace(event: KeyboardEvent<HTMLElement>) {
    if (event.target !== event.currentTarget) return; // let inputs and buttons inside handle their own keys
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.currentTarget.click();
    }
}
