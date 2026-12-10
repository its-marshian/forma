/**
 * Phone frames for mobile apps: the device's status bar and home indicator take space at the top and
 * bottom of the screen, and the app only gets what is left (the safe area), as on a real phone.
 * Sizes follow iPhone safe areas; Android phones of the same size are close enough for layout.
 */
export interface PhoneChrome {
    /** Height of the status bar (top safe area). */
    statusBar: number;
    /** Height of the home indicator area (bottom safe area). */
    homeIndicator: number;
    /** Corner radius of the screen. */
    radius: number;
    /** Phones with a Dynamic Island show it in the status bar. */
    island: boolean;
}

const MAX_PHONE_WIDTH = 480;

export function phoneChromeFor(size: { width: number; height: number }, isMobileApp: boolean): PhoneChrome | null {
    const { width, height } = size;
    if (!isMobileApp || width > MAX_PHONE_WIDTH || height <= width) return null;
    // iPhone 14 Pro and later (Dynamic Island): 393×852 and up.
    if (height >= 852) return { statusBar: 59, homeIndicator: 34, radius: 55, island: true };
    // iPhone X – 14 (notch): 375×812 to 430×932 without the island.
    if (height >= 812) return { statusBar: 47, homeIndicator: 34, radius: 47, island: false };
    // Home-button phones (iPhone 8, SE): a thin status bar, square screen.
    return { statusBar: 20, homeIndicator: 0, radius: 0, island: false };
}

/** The height the app gets inside a phone frame. */
export function appViewportHeight(height: number, chrome: PhoneChrome | null): number {
    return chrome ? Math.max(0, height - chrome.statusBar - chrome.homeIndicator) : height;
}

/** The app's colours behind the status bar and home indicator. */
export interface EdgeColors {
    top: string;
    bottom: string;
}

export const DEFAULT_EDGE_COLORS: EdgeColors = { top: 'rgb(255, 255, 255)', bottom: 'rgb(255, 255, 255)' };

/** Whether a colour (`rgb(r, g, b)`) is dark, so the status bar's time and icons turn white. */
export function isDarkColor(color: string): boolean {
    const match = color.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
    if (!match) return false;
    const [r, g, b] = match.slice(1, 4).map((v) => Number(v) / 255) as [number, number, number];
    const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    // Below this, white text has more contrast than black.
    return luminance < 0.179;
}
