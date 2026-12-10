'use client';

import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { toBrowserPreviewUrl } from '@/utils/preview-proxy';
import { RouterType } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { Tooltip, TooltipContent, TooltipTrigger } from '@onlook/ui/tooltip';
import { cn } from '@onlook/ui/utils';
import { ExternalLink, Monitor, RotateCw, Smartphone, Tablet, type LucideIcon } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ExpoGoButton } from './expo-go';

export type Device = 'desktop' | 'tablet' | 'phone';

const DEVICES: Record<Device, { width: number; height: number; icon: LucideIcon }> = {
    desktop: { width: 1440, height: 900, icon: Monitor },
    tablet: { width: 834, height: 1112, icon: Tablet },
    phone: { width: 390, height: 844, icon: Smartphone },
};

const DEVICE_KEY = 'lathe_preview_device';

/** Extra size the device chrome adds around the page, used to scale the whole device to fit. */
const CHROME: Record<Device, { x: number; y: number }> = {
    desktop: { x: 2, y: 38 },
    tablet: { x: 36, y: 36 },
    phone: { x: 24, y: 24 },
};

function useSavedDevice(initial: Device) {
    const [device, setDevice] = useState<Device>(initial);
    useEffect(() => {
        const saved = window.localStorage.getItem(DEVICE_KEY);
        if (saved === 'desktop' || saved === 'tablet' || saved === 'phone') setDevice(saved);
    }, []);
    const update = (next: Device) => {
        setDevice(next);
        window.localStorage.setItem(DEVICE_KEY, next);
    };
    return [device, update] as const;
}

/** Scale that fits `width`×`height` into the element's box (never above 1). */
function useFitScale(width: number, height: number) {
    const ref = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const update = () => {
            const PAD = 48;
            const s = Math.min((el.clientWidth - PAD) / width, (el.clientHeight - PAD) / height, 1);
            setScale(Math.max(s, 0.1));
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => observer.disconnect();
    }, [width, height]);
    return { ref, scale };
}

function ToolbarButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    onClick={onClick}
                    aria-label={label}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-foreground-tertiary transition-colors hover:bg-background-hover hover:text-foreground-primary"
                >
                    {children}
                </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" hideArrow>
                {label}
            </TooltipContent>
        </Tooltip>
    );
}

/**
 * The running app inside a device frame (desktop browser, tablet or phone), fully clickable.
 * Used by Preview mode and by the Autonomous workspace. It loads its own copy of the page, so
 * the canvas frames (and their editor connection) are untouched.
 */
export const DevicePreview = observer(
    ({ defaultDevice = 'desktop', onExit }: { defaultDevice?: Device; onExit?: () => void }) => {
        const t = useTranslations();
        const editorEngine = useEditorEngine();
        const [device, setDevice] = useSavedDevice(defaultDevice);
        const [reloadKey, setReloadKey] = useState(0);
        const [loaded, setLoaded] = useState(false);

        const frame = editorEngine.frames.getAll()[0]?.frame;
        const isMobileApp = editorEngine.activeSandbox.routerConfig?.type === RouterType.EXPO;
        const url = frame ? toBrowserPreviewUrl(frame.url) : null;
        const spec = DEVICES[device];
        const chrome = CHROME[device];
        const { ref, scale } = useFitScale(spec.width + chrome.x, spec.height + chrome.y);

        useEffect(() => setLoaded(false), [url, reloadKey]);

        const deviceLabels: Record<Device, string> = {
            desktop: t(transKeys.editor.devicePreview.desktop),
            tablet: t(transKeys.editor.devicePreview.tablet),
            phone: t(transKeys.editor.devicePreview.phone),
        };

        const page = url ? (
            <div className="relative h-full w-full bg-white">
                <iframe
                    key={`${url}-${reloadKey}`}
                    src={url}
                    title={frame?.id}
                    onLoad={() => setLoaded(true)}
                    className="h-full w-full border-0"
                    sandbox="allow-modals allow-forms allow-same-origin allow-scripts allow-popups allow-downloads"
                    allow="geolocation; microphone; camera; midi; encrypted-media"
                />
                {!loaded && (
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background-secondary text-mini text-foreground-secondary">
                        <Icons.LoadingSpinner className="h-4 w-4 animate-spin" />
                        {t(transKeys.editor.devicePreview.loading)}
                    </div>
                )}
            </div>
        ) : (
            <div className="flex h-full w-full items-center justify-center bg-background-secondary text-mini text-foreground-secondary">
                {t(transKeys.editor.devicePreview.noFrame)}
            </div>
        );

        let path = '/';
        try {
            path = frame ? new URL(frame.url).pathname : '/';
        } catch {
            // keep "/"
        }

        return (
            <div className="flex h-full w-full flex-col bg-background">
                <div className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border px-3">
                    <div className="flex items-center rounded-lg border border-border bg-background-secondary p-0.5">
                        {(Object.keys(DEVICES) as Device[]).map((key) => {
                            const Icon = DEVICES[key].icon;
                            const active = key === device;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setDevice(key)}
                                    aria-pressed={active}
                                    className={cn(
                                        'flex h-6 items-center gap-1.5 rounded-md px-2.5 text-mini font-medium transition-colors',
                                        active
                                            ? 'bg-background-active text-foreground-primary'
                                            : 'text-foreground-tertiary hover:text-foreground-primary',
                                    )}
                                >
                                    <Icon className={cn('h-3.5 w-3.5', active && 'text-straw-400')} />
                                    {deviceLabels[key]}
                                </button>
                            );
                        })}
                    </div>
                    <span className="hidden font-mono text-micro text-foreground-tertiary md:block">
                        {spec.width} × {spec.height} · {Math.round(scale * 100)}%
                    </span>
                    <div className="flex items-center gap-1">
                        {isMobileApp && frame && <ExpoGoButton frameUrl={frame.url} />}
                        <ToolbarButton label={t(transKeys.editor.devicePreview.reload)} onClick={() => setReloadKey((k) => k + 1)}>
                            <RotateCw className="h-3.5 w-3.5" />
                        </ToolbarButton>
                        {url && (
                            <ToolbarButton
                                label={t(transKeys.editor.devicePreview.openInNewTab)}
                                onClick={() => window.open(url, '_blank', 'noopener')}
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                            </ToolbarButton>
                        )}
                        {onExit && (
                            <button
                                type="button"
                                onClick={onExit}
                                className="ml-1 h-7 rounded-lg border border-border px-2.5 text-mini font-medium text-foreground-secondary transition-colors hover:bg-background-hover hover:text-foreground-primary"
                            >
                                {t(transKeys.editor.devicePreview.exit)}
                            </button>
                        )}
                    </div>
                </div>

                <div
                    ref={ref}
                    className="relative min-h-0 flex-1 overflow-hidden"
                    style={{
                        backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1px)',
                        backgroundSize: '16px 16px',
                    }}
                >
                    <div
                        className="absolute left-1/2 top-1/2"
                        style={{
                            width: spec.width + chrome.x,
                            height: spec.height + chrome.y,
                            transform: `translate(-50%, -50%) scale(${scale})`,
                            transformOrigin: 'center',
                        }}
                    >
                        {device === 'desktop' && (
                            <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-background-tertiary shadow-2xl shadow-black/50">
                                <div className="flex h-9 shrink-0 items-center gap-3 px-3">
                                    <div className="flex gap-1.5">
                                        <span className="h-3 w-3 rounded-full bg-foreground-tertiary/40" />
                                        <span className="h-3 w-3 rounded-full bg-foreground-tertiary/40" />
                                        <span className="h-3 w-3 rounded-full bg-foreground-tertiary/40" />
                                    </div>
                                    <div className="mx-auto flex h-6 w-1/2 items-center justify-center rounded-md bg-background-secondary font-mono text-[11px] text-foreground-tertiary">
                                        {path}
                                    </div>
                                </div>
                                <div className="min-h-0 flex-1">{page}</div>
                            </div>
                        )}
                        {device === 'tablet' && (
                            <div className="h-full w-full rounded-[36px] border border-border bg-[#0b0b0c] p-[18px] shadow-2xl shadow-black/50">
                                <div className="h-full w-full overflow-hidden rounded-[18px]">{page}</div>
                            </div>
                        )}
                        {device === 'phone' && (
                            <div className="relative h-full w-full rounded-[52px] border border-border bg-[#0b0b0c] p-3 shadow-2xl shadow-black/50">
                                <div className="h-full w-full overflow-hidden rounded-[42px]">{page}</div>
                                <div className="pointer-events-none absolute left-1/2 top-[22px] h-[26px] w-[110px] -translate-x-1/2 rounded-full bg-[#0b0b0c]" />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    },
);
