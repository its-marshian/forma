import { useEditorEngine } from '@/components/store/editor';
import { transKeys } from '@/i18n/keys';
import { Icons } from '@onlook/ui/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@onlook/ui/popover';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

/** Keep the canvas from treating clicks on the badge as a drag or a screen selection. */
const stop = (e: MouseEvent) => e.stopPropagation();

/** Show at most this many files per module. */
const MAX_FILES = 3;

/**
 * On each screen of a mobile app that imports phone-only modules (maps, secure storage…):
 * a "Phone only" badge saying the canvas can't show them and Expo Go can.
 */
export const NativeOnlyBadge = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const uses = editorEngine.nativeOnly.uses;
    if (uses.length === 0) return null;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    onMouseDown={stop}
                    onClick={stop}
                    className="flex items-center gap-1 rounded px-1 leading-none text-sky-400 hover:text-sky-300"
                >
                    <Icons.Mobile className="h-3 w-3" />
                    {t(transKeys.editor.nativeOnly.badge)}
                </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0" onMouseDown={stop} onClick={stop}>
                <div className="border-b border-border px-3 py-2">
                    <p className="text-small font-medium text-foreground-primary">{t(transKeys.editor.nativeOnly.title)}</p>
                    <p className="text-mini text-foreground-tertiary">{t(transKeys.editor.nativeOnly.description)}</p>
                </div>
                <ul className="max-h-64 overflow-y-auto py-1">
                    {uses.map(({ module, files }) => {
                        const shown = files.slice(0, MAX_FILES).join(', ') + (files.length > MAX_FILES ? ', …' : '');
                        return (
                            <li key={module.match} className="px-3 py-1.5">
                                <p className="font-mono text-mini text-foreground-primary">{module.name}</p>
                                <p className="truncate text-micro text-foreground-tertiary" title={files.join('\n')}>
                                    {t(transKeys.editor.nativeOnly.usedIn, { files: shown })}
                                </p>
                                {!module.expoGo && (
                                    <p className="text-micro text-amber-400">{t(transKeys.editor.nativeOnly.needsBuild)}</p>
                                )}
                            </li>
                        );
                    })}
                </ul>
            </PopoverContent>
        </Popover>
    );
});
