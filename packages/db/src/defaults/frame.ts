import type { Frame as DbFrame } from '@onlook/db';
import { v4 as uuidv4 } from 'uuid';

export enum DefaultFrameType {
    DESKTOP = 'desktop',
    MOBILE = 'mobile',
}

export const DefaultDesktopFrame = {
    x: '150',
    y: '40',
    width: '1536',
    height: '960',
} as const;

export const DefaultMobileFrame = {
    x: '1600',
    y: '0',
    width: '440',
    height: '956',
} as const;

const DefaultFrame: Record<DefaultFrameType, { x: string; y: string; width: string; height: string }> = {
    [DefaultFrameType.DESKTOP]: DefaultDesktopFrame,
    [DefaultFrameType.MOBILE]: DefaultMobileFrame,
} as const;

export const createDefaultFrame = (
    {
        canvasId,
        branchId,
        url,
        type = DefaultFrameType.DESKTOP,
        overrides,
    }: {
        canvasId: string;
        branchId: string;
        url: string;
        type?: DefaultFrameType;
        overrides?: Partial<DbFrame>
    },
): DbFrame => {
    const defaultFrame = DefaultFrame[type];
    return {
        id: uuidv4(),
        canvasId,
        branchId,
        url,
        x: defaultFrame.x,
        y: defaultFrame.y,
        width: defaultFrame.width,
        height: defaultFrame.height,
        ...overrides,

        // deprecated
        type: null,
    };
};

/** Space between the desktop and phone screens on the canvas. */
const SCREEN_GAP = 120;
/** A common phone size (iPhone 14/15), so the phone screen looks like a real phone. */
const PHONE_SIZE = { width: '390', height: '844' } as const;

/**
 * A new project's screens: desktop with a phone beside it, so mobile is never an afterthought
 * (plan 2B item 7). Mobile apps get only the phone.
 */
export const createDefaultFrames = ({
    canvasId,
    branchId,
    url,
    mobileApp = false,
}: {
    canvasId: string;
    branchId: string;
    url: string;
    mobileApp?: boolean;
}): DbFrame[] => {
    const desktop = createDefaultFrame({ canvasId, branchId, url, type: DefaultFrameType.DESKTOP });
    if (mobileApp) {
        return [
            createDefaultFrame({
                canvasId,
                branchId,
                url,
                type: DefaultFrameType.MOBILE,
                overrides: { x: desktop.x, y: desktop.y, ...PHONE_SIZE },
            }),
        ];
    }
    const phone = createDefaultFrame({
        canvasId,
        branchId,
        url,
        type: DefaultFrameType.MOBILE,
        overrides: {
            x: String(Number(desktop.x) + Number(desktop.width) + SCREEN_GAP),
            y: desktop.y,
            ...PHONE_SIZE,
        },
    });
    return [desktop, phone];
};
