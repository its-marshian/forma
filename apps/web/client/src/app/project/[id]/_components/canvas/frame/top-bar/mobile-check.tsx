import { useEditorEngine } from '@/components/store/editor';
import { trackJourney } from '@/utils/analytics/journey';
import type { MobileIssue } from '@/components/store/editor/mobile-check';
import { transKeys } from '@/i18n/keys';
import type { DomElement } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@onlook/ui/popover';
import { cn } from '@onlook/ui/utils';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';
import { askAi } from '../../../right-panel/simple-tab/shared';

/** Keep the canvas from treating clicks on the badge as a drag or a screen selection. */
const stop = (e: MouseEvent) => e.stopPropagation();

/**
 * On each phone screen's label: whether the page works on a phone, and if not what breaks, with
 * "Fix it" sending the list to the AI (plan 2B item 7).
 */
export const MobileCheckBadge = observer(({ frameId }: { frameId: string }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const issues = editorEngine.mobileCheck.issues.get(frameId);
    if (!issues) return null;

    const describe = (issue: MobileIssue): string => {
        const name = issue.text ? `“${issue.text}”` : t(transKeys.editor.mobileCheck.element, { tag: issue.tagName });
        switch (issue.kind) {
            case 'overflow':
                return t(transKeys.editor.mobileCheck.overflow, { name });
            case 'overlap':
                return t(transKeys.editor.mobileCheck.overlap, { name, other: issue.otherText ? `“${issue.otherText}”` : '' });
            case 'tapTarget':
                return t(transKeys.editor.mobileCheck.tapTarget, {
                    name,
                    size: `${issue.width}×${issue.height}`,
                });
        }
    };

    const show = async (issue: MobileIssue) => {
        const view = editorEngine.frames.get(frameId)?.view;
        if (!view || !issue.domId) return;
        const el: DomElement | null = await view.getElementByDomId(issue.domId, true);
        if (el) editorEngine.elements.click([el]);
    };

    const fix = () => {
        const list = issues
            .map((issue) => `- ${describe(issue)}${issue.oid ? ` (<${issue.tagName}> data-oid="${issue.oid}")` : ''}`)
            .join('\n');
        trackJourney('phone_fix_requested', { issues: issues.length });
        void askAi(editorEngine, t(transKeys.editor.mobileCheck.fixPrompt, { issues: list }));
    };

    const ok = issues.length === 0;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    onMouseDown={stop}
                    onClick={stop}
                    className={cn(
                        'flex items-center gap-1 rounded px-1 leading-none',
                        ok ? 'text-foreground-tertiary hover:text-foreground-secondary' : 'text-amber-400 hover:text-amber-300',
                    )}
                >
                    {ok ? <Icons.Check className="h-3 w-3" /> : <Icons.ExclamationTriangle className="h-3 w-3" />}
                    {ok
                        ? t(transKeys.editor.mobileCheck.ok)
                        : t(transKeys.editor.mobileCheck.issues, { count: issues.length })}
                </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 p-0" onMouseDown={stop} onClick={stop}>
                <div className="border-b border-border px-3 py-2">
                    <p className="text-small font-medium text-foreground-primary">{t(transKeys.editor.mobileCheck.title)}</p>
                    <p className="text-mini text-foreground-tertiary">
                        {ok ? t(transKeys.editor.mobileCheck.okDescription) : t(transKeys.editor.mobileCheck.description)}
                    </p>
                </div>
                {!ok && (
                    <>
                        <ul className="max-h-64 overflow-y-auto py-1">
                            {issues.map((issue, index) => (
                                <li key={`${issue.kind}-${issue.domId ?? index}`}>
                                    <button
                                        type="button"
                                        onClick={() => void show(issue)}
                                        className="flex w-full items-start gap-2 px-3 py-1.5 text-left text-mini text-foreground-secondary hover:bg-background-active hover:text-foreground-primary"
                                    >
                                        <Icons.ExclamationTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                                        <span className="line-clamp-2">{describe(issue)}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <div className="border-t border-border p-2">
                            <button
                                type="button"
                                onClick={fix}
                                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-straw-400 text-mini font-medium text-black hover:bg-straw-300"
                            >
                                <Icons.Sparkles className="h-3.5 w-3.5" />
                                {t(transKeys.editor.mobileCheck.fix)}
                            </button>
                        </div>
                    </>
                )}
            </PopoverContent>
        </Popover>
    );
});
