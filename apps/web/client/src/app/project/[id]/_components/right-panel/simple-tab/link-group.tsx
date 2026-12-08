import { useEditorEngine } from '@/components/store/editor';
import { readJsxAttribute, setJsxAttributes, type JsxAttributeValue } from '@/components/store/editor/code/attributes';
import { transKeys } from '@/i18n/keys';
import type { DomElement, PageNode } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { askAi, Group, Row, Segmented } from './shared';

type LinkKind = 'page' | 'web' | 'email' | 'phone';

const INPUT_CLASS =
    'h-8 w-full rounded-lg border border-border bg-background-secondary px-2.5 text-mini text-foreground-primary outline-none placeholder:text-foreground-tertiary focus:border-straw-400';

function flattenPages(nodes: PageNode[]): string[] {
    const paths: string[] = [];
    for (const node of nodes) {
        // Dynamic routes such as /blog/[slug] are not a single page to link to.
        if (node.path && !node.path.includes('[')) paths.push(node.path);
        if (node.children) paths.push(...flattenPages(node.children));
    }
    return Array.from(new Set(paths));
}

function parseHref(href: string): { kind: LinkKind; value: string } {
    if (href.startsWith('mailto:')) return { kind: 'email', value: href.slice(7) };
    if (href.startsWith('tel:')) return { kind: 'phone', value: href.slice(4) };
    if (href.startsWith('/') || href.startsWith('#')) return { kind: 'page', value: href };
    return { kind: 'web', value: href };
}

/** Turns what the person typed into an href, or null if it is not usable. */
function buildHref(kind: LinkKind, raw: string): string | null {
    const value = raw.trim();
    if (!value) return null;
    switch (kind) {
        case 'page':
            return value;
        case 'web': {
            try {
                const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
                return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
            } catch {
                return null;
            }
        }
        case 'email':
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? `mailto:${value}` : null;
        case 'phone': {
            const digits = value.replace(/[^\d+]/g, '');
            return digits.replace('+', '').length >= 5 ? `tel:${digits}` : null;
        }
    }
}

/** Set where a link or button goes: a page of the site, a website, an email or a phone number. */
export const LinkGroup = observer(({ element }: { element: DomElement }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const isLink = element.tagName.toLowerCase() === 'a';
    const [current, setCurrent] = useState<JsxAttributeValue | null>(null);
    const [kind, setKind] = useState<LinkKind>('page');
    const [value, setValue] = useState('');
    const [saving, setSaving] = useState(false);
    const pages = flattenPages(editorEngine.pages.tree);

    useEffect(() => {
        let cancelled = false;
        setCurrent(null);
        setKind('page');
        setValue('');
        if (!isLink) return;
        void readJsxAttribute(editorEngine, element, 'href').then((attr) => {
            if (cancelled || !attr) return;
            setCurrent(attr);
            if (attr.kind === 'string') {
                const parsed = parseHref(attr.value);
                setKind(parsed.kind);
                setValue(parsed.value);
            }
        });
        return () => {
            cancelled = true;
        };
        // Re-read only when another element is selected.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [element.oid, element.domId, isLink]);

    const save = async () => {
        const href = buildHref(kind, value);
        if (!href) {
            toast.error(t(transKeys.editor.simple.link.invalid));
            return;
        }
        setSaving(true);
        try {
            // A plain link is changed in code directly. A button needs a link added around it, and a
            // link computed in code (a menu built from a list) would change every item: both go to the AI.
            const written = isLink && current?.kind !== 'expression'
                ? await setJsxAttributes(editorEngine, element, { href })
                : false;
            if (written) {
                setCurrent({ kind: 'string', value: href });
                toast.success(t(transKeys.editor.simple.link.saved));
            } else {
                await askAi(editorEngine, t(transKeys.editor.simple.link.aiPrompt, { target: href }));
            }
        } catch (error) {
            console.error('Failed to set link', error);
            toast.error(t(transKeys.editor.simple.link.failed));
        } finally {
            setSaving(false);
        }
    };

    const placeholder = {
        page: '',
        web: 'https://example.com',
        email: t(transKeys.editor.simple.link.emailPlaceholder),
        phone: t(transKeys.editor.simple.link.phonePlaceholder),
    }[kind];

    return (
        <Group title={t(transKeys.editor.simple.link.title)}>
            <Row label={t(transKeys.editor.simple.link.goesTo)}>
                <Segmented
                    options={(['page', 'web', 'email', 'phone'] as const).map((id) => ({
                        id,
                        label: t(transKeys.editor.simple.link.kinds[id]),
                    }))}
                    active={kind}
                    onPick={(id) => {
                        setKind(id);
                        setValue(id === 'page' ? (pages[0] ?? '/') : '');
                    }}
                />
            </Row>
            {kind === 'page' ? (
                <select
                    aria-label={t(transKeys.editor.simple.link.kinds.page)}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className={INPUT_CLASS}
                >
                    {value === '' && <option value="">{t(transKeys.editor.simple.link.pagePlaceholder)}</option>}
                    {value && !pages.includes(value) && <option value={value}>{value}</option>}
                    {pages.map((path) => (
                        <option key={path} value={path}>
                            {path === '/' ? t(transKeys.editor.simple.link.home) : path}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    type={kind === 'email' ? 'email' : kind === 'phone' ? 'tel' : 'url'}
                    aria-label={t(transKeys.editor.simple.link.kinds[kind])}
                    placeholder={placeholder}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') void save();
                    }}
                    className={INPUT_CLASS}
                />
            )}
            {(!isLink || current?.kind === 'expression') && (
                <p className="text-micro text-foreground-tertiary">
                    {isLink ? t(transKeys.editor.simple.link.computed) : t(transKeys.editor.simple.link.button)}
                </p>
            )}
            <button
                type="button"
                disabled={saving || !value.trim()}
                onClick={() => void save()}
                className="flex h-8 w-full items-center justify-center gap-2 rounded-lg bg-foreground-primary text-mini font-medium text-background-primary hover:opacity-90 disabled:opacity-50"
            >
                {saving ? <Icons.LoadingSpinner className="h-3.5 w-3.5 animate-spin" /> : <Icons.Link className="h-3.5 w-3.5" />}
                {isLink && current?.kind !== 'expression'
                    ? t(transKeys.editor.simple.link.save)
                    : t(transKeys.editor.simple.link.askAi)}
            </button>
        </Group>
    );
});
