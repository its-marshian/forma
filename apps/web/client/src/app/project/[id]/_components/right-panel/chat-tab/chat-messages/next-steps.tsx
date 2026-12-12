import { useEditorEngine } from '@/components/store/editor';
import { trackJourney } from '@/utils/analytics/journey';
import { readSiteDetails } from '@/components/store/editor/code/site-details';
import type { EditorEngine } from '@/components/store/editor/engine';
import { transKeys } from '@/i18n/keys';
import { pickNextSteps, type NextStepId, type SiteFacts } from '@/utils/next-steps';
import type { PageNode } from '@onlook/models';
import type { FileEntry } from '@onlook/file-system/hooks';
import { Icons } from '@onlook/ui/icons';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { askAi } from '../../simple-tab/shared';

const SOURCE_DIRS = ['app', 'src/app', 'components', 'src/components'];
const SOURCE_FILE = /\.(tsx|jsx|ts|js|mdx)$/;
const MAX_FILES = 60;
const MAX_FILE_CHARS = 50_000;
const STARTER_TITLE = 'Create Next App';

/** Suggestions already used, per open project, so they aren't offered again this session. */
const usedByEngine = new WeakMap<EditorEngine, Set<NextStepId>>();
const usedFor = (editorEngine: EditorEngine) => {
    let used = usedByEngine.get(editorEngine);
    if (!used) usedByEngine.set(editorEngine, (used = new Set()));
    return used;
};

function flattenRoutes(nodes: PageNode[]): string[] {
    return nodes.flatMap((node) => [node.path, ...flattenRoutes(node.children ?? [])]);
}

function sourceFiles(entries: FileEntry[]): string[] {
    return entries.flatMap((entry) =>
        entry.isDirectory ? sourceFiles(entry.children ?? []) : SOURCE_FILE.test(entry.name) ? [entry.path] : [],
    );
}

async function gatherFacts(editorEngine: EditorEngine): Promise<SiteFacts> {
    const fs = editorEngine.fileSystem;
    const paths: string[] = [];
    for (const dir of SOURCE_DIRS) {
        try {
            paths.push(...sourceFiles(await fs.readDirectory(dir)));
        } catch {
            // Not there.
        }
    }
    const texts = await Promise.all(
        paths.slice(0, MAX_FILES).map(async (path) => {
            try {
                const content = await fs.readFile(path);
                return typeof content === 'string' ? content.slice(0, MAX_FILE_CHARS) : '';
            } catch {
                return '';
            }
        }),
    );
    const details = await readSiteDetails(editorEngine);
    const phoneIssues = [...editorEngine.mobileCheck.issues.values()].reduce((sum, list) => sum + list.length, 0);
    return {
        routes: flattenRoutes(editorEngine.pages.tree),
        source: texts.join('\n'),
        phoneIssues,
        defaultTitle: details.title === STARTER_TITLE,
    };
}

/**
 * One-click ideas for what to do next, chosen from what the site is missing (plan 2B item 9).
 * Shown in Simple mode on the empty chat and after each AI change; `refreshKey` re-checks the site.
 */
export const NextSteps = observer(
    ({ refreshKey, className, centered = false }: { refreshKey: number; className?: string; centered?: boolean }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const [steps, setSteps] = useState<NextStepId[]>([]);

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            try {
                const facts = await gatherFacts(editorEngine);
                if (cancelled) return;
                setSteps(pickNextSteps(facts, { skip: [...usedFor(editorEngine)], turn: refreshKey }));
            } catch (error) {
                console.error('Failed to suggest next steps', error);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [editorEngine, refreshKey]);

    if (steps.length === 0) return null;

    const run = (id: NextStepId) => {
        usedFor(editorEngine).add(id);
        trackJourney('suggestion_clicked', { id });
        setSteps((current) => current.filter((step) => step !== id));
        void askAi(editorEngine, t(transKeys.editor.nextSteps.items[id].prompt));
    };

    return (
        <div className={className}>
            <p className="mb-1.5 text-mini text-foreground-tertiary">{t(transKeys.editor.nextSteps.title)}</p>
            <div className={centered ? 'flex flex-wrap justify-center gap-1.5' : 'flex flex-wrap gap-1.5'}>
                {steps.map((id) => (
                    <button
                        key={id}
                        type="button"
                        disabled={editorEngine.chat.isStreaming}
                        onClick={() => run(id)}
                        className="flex items-center gap-1.5 rounded-full border border-border bg-background-secondary px-2.5 py-1 text-mini text-foreground-secondary transition-colors hover:border-straw-400/40 hover:text-foreground-primary disabled:opacity-50"
                    >
                        <Icons.Sparkles className="h-3 w-3 flex-shrink-0" />
                        {t(transKeys.editor.nextSteps.items[id].label)}
                    </button>
                ))}
            </div>
        </div>
    );
    },
);
