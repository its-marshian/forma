import { isDarkColor, type PhoneChrome } from '@/utils/phone-chrome';

/**
 * The phone's status bar: time on the left, signal, Wi-Fi and battery on the right, over the app's
 * own top colour, with white icons on dark apps like iOS does. Decorative.
 */
export const PhoneStatusBar = ({ chrome, background }: { chrome: PhoneChrome; background: string }) => {
    const compact = chrome.statusBar < 30;
    const dark = isDarkColor(background);
    return (
        <div
            aria-hidden
            className="relative flex shrink-0 select-none items-center justify-between transition-colors"
            style={{
                height: chrome.statusBar,
                background,
                color: dark ? '#fff' : '#000',
                padding: compact ? '0 8px' : `${chrome.island ? 6 : 2}px 28px 0 36px`,
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
            }}
        >
            <span className="font-semibold" style={{ fontSize: compact ? 12 : 17, letterSpacing: '-0.01em' }}>
                9:41
            </span>
            {chrome.island && (
                <div
                    className="absolute left-1/2 -translate-x-1/2 rounded-full bg-black"
                    style={{ top: 11, width: 125, height: 37 }}
                />
            )}
            <div className="flex items-center" style={{ gap: compact ? 4 : 6 }}>
                {/* Signal */}
                <svg width={compact ? 15 : 18} height={compact ? 10 : 12} viewBox="0 0 18 12" fill="currentColor">
                    <rect x="0" y="8" width="3" height="4" rx="1" />
                    <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                    <rect x="10" y="3" width="3" height="9" rx="1" />
                    <rect x="15" y="0" width="3" height="12" rx="1" />
                </svg>
                {/* Wi-Fi */}
                <svg width={compact ? 14 : 16} height={compact ? 10 : 12} viewBox="0 0 16 12" fill="currentColor">
                    <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4C5.2.4 2.7 1.5.8 3.3L2 4.6c1.6-1.5 3.7-2.4 6-2.4Z" />
                    <path d="M8 5.7c1.4 0 2.6.5 3.6 1.4l1.2-1.3A7 7 0 0 0 8 3.9a7 7 0 0 0-4.8 1.9l1.2 1.3c1-.9 2.2-1.4 3.6-1.4Z" />
                    <path d="M8 9.2c.5 0 1 .2 1.3.5L8 11.6 6.7 9.7c.3-.3.8-.5 1.3-.5Z" />
                </svg>
                {/* Battery */}
                <div className="flex items-center" style={{ gap: 1 }}>
                    <div
                        className="rounded-[4px] border border-current p-[1.5px]"
                        style={{ width: compact ? 22 : 25, height: compact ? 11 : 12, borderColor: 'color-mix(in srgb, currentColor 40%, transparent)' }}
                    >
                        <div className="h-full w-[80%] rounded-[2px] bg-current" />
                    </div>
                    <div className="h-1 w-[1.5px] rounded-r bg-current opacity-40" />
                </div>
            </div>
        </div>
    );
};

/** The home indicator bar at the bottom of phones without a home button, over the app's bottom colour. Decorative. */
export const PhoneHomeIndicator = ({ chrome, background }: { chrome: PhoneChrome; background: string }) => {
    if (chrome.homeIndicator === 0) return null;
    return (
        <div
            aria-hidden
            className="flex shrink-0 items-end justify-center transition-colors"
            style={{ height: chrome.homeIndicator, background }}
        >
            <div
                className="mb-2 h-[5px] w-[134px] rounded-full"
                style={{ background: isDarkColor(background) ? '#fff' : '#000' }}
            />
        </div>
    );
};
