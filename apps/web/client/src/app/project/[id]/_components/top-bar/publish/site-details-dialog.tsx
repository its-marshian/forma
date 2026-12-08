import { useEditorEngine } from '@/components/store/editor';
import { trackJourney } from '@/utils/analytics/journey';
import {
    readSiteDetails,
    readSiteImage,
    SITE_IMAGE_MAX_BYTES,
    siteImageAccept,
    writeSiteDetails,
    writeSiteImage,
    type SiteImageKind,
} from '@/components/store/editor/code/site-details';
import { transKeys } from '@/i18n/keys';
import { Button } from '@onlook/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@onlook/ui/dialog';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { askAi } from '../../right-panel/simple-tab/shared';

/** What search engines show before cutting text off. */
const TITLE_HINT = 60;
const DESCRIPTION_HINT = 160;

/**
 * How the site looks in Google and when shared (plan 2B item 8): title, description, share image
 * and icon, in plain words. Title and description go into the layout's metadata; the images are
 * files Next.js picks up by name.
 */
export const SiteDetailsDialog = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const open = editorEngine.state.siteDetailsOpen;
    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                editorEngine.state.siteDetailsOpen = next;
            }}
        >
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t(transKeys.editor.siteDetails.title)}</DialogTitle>
                    <DialogDescription>{t(transKeys.editor.siteDetails.description)}</DialogDescription>
                </DialogHeader>
                {open && <Body />}
            </DialogContent>
        </Dialog>
    );
});

const Body = observer(() => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const [loaded, setLoaded] = useState(false);
    const [editable, setEditable] = useState(true);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [saving, setSaving] = useState(false);
    const [images, setImages] = useState<Record<SiteImageKind, string | null>>({ icon: null, share: null });

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const [details, icon, share] = await Promise.all([
                readSiteDetails(editorEngine),
                readSiteImage(editorEngine, 'icon'),
                readSiteImage(editorEngine, 'share'),
            ]);
            if (cancelled) return;
            setTitle(details.title);
            setDescription(details.description);
            setEditable(details.editable);
            setImages({ icon, share });
            setLoaded(true);
        })();
        return () => {
            cancelled = true;
        };
    }, [editorEngine]);

    // Free the previews' memory when they change or the dialog closes.
    useEffect(
        () => () => {
            for (const url of Object.values(images)) if (url) URL.revokeObjectURL(url);
        },
        [images],
    );

    const close = () => {
        editorEngine.state.siteDetailsOpen = false;
    };

    const save = async () => {
        setSaving(true);
        try {
            if (editable && (await writeSiteDetails(editorEngine, { title, description }))) {
                toast.success(t(transKeys.editor.siteDetails.saved));
                trackJourney('site_details_saved');
                close();
                return;
            }
            // Set in a way only the AI should change: hand it over with the new words.
            close();
            await askAi(editorEngine, t(transKeys.editor.siteDetails.setPrompt, { title, description }));
        } finally {
            setSaving(false);
        }
    };

    const upload = async (kind: SiteImageKind, file: File | undefined) => {
        if (!file) return;
        if (file.size > SITE_IMAGE_MAX_BYTES[kind]) {
            toast.error(t(transKeys.editor.siteDetails.tooLarge[kind]));
            return;
        }
        try {
            if (!(await writeSiteImage(editorEngine, kind, file))) {
                toast.error(t(transKeys.editor.siteDetails.wrongType));
                return;
            }
            setImages((current) => ({ ...current, [kind]: URL.createObjectURL(file) }));
            toast.success(t(transKeys.editor.siteDetails.imageSaved[kind]));
        } catch (error) {
            console.error('Failed to save site image', error);
            toast.error(t(transKeys.editor.siteDetails.imageFailed));
        }
    };

    if (!loaded) {
        return (
            <div className="flex justify-center py-10">
                <Icons.LoadingSpinner className="h-5 w-5 animate-spin" />
            </div>
        );
    }

    const shownTitle = title || t(transKeys.editor.siteDetails.titlePlaceholder);

    return (
        <div className="flex flex-col gap-5">
            {/* Roughly how a search result looks. */}
            <div className="rounded-lg border border-border bg-white p-3 text-left font-sans">
                <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-zinc-100">
                        {images.icon ? <img src={images.icon} alt="" className="h-4 w-4 object-contain" /> : null}
                    </span>
                    <span className="truncate text-xs text-zinc-600">{t(transKeys.editor.siteDetails.yourSite)}</span>
                </div>
                <p className="mt-1 truncate text-lg leading-snug text-[#1a0dab]">{shownTitle}</p>
                <p className="line-clamp-2 text-sm text-zinc-600">
                    {description || t(transKeys.editor.siteDetails.descriptionPlaceholder)}
                </p>
            </div>

            <label className="flex flex-col gap-1.5">
                <span className="flex items-baseline justify-between text-small text-foreground-primary">
                    {t(transKeys.editor.siteDetails.titleLabel)}
                    <Count value={title} hint={TITLE_HINT} />
                </span>
                <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t(transKeys.editor.siteDetails.titlePlaceholder)}
                    className="h-9 rounded-md border border-border bg-background-secondary px-2.5 text-small outline-none focus:border-foreground-tertiary"
                />
            </label>
            <label className="flex flex-col gap-1.5">
                <span className="flex items-baseline justify-between text-small text-foreground-primary">
                    {t(transKeys.editor.siteDetails.descriptionLabel)}
                    <Count value={description} hint={DESCRIPTION_HINT} />
                </span>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder={t(transKeys.editor.siteDetails.descriptionPlaceholder)}
                    className="resize-none rounded-md border border-border bg-background-secondary px-2.5 py-2 text-small outline-none focus:border-foreground-tertiary"
                />
            </label>

            <div className="grid grid-cols-[1fr_auto] gap-4">
                <ImagePicker
                    kind="share"
                    url={images.share}
                    label={t(transKeys.editor.siteDetails.shareImage)}
                    hint={t(transKeys.editor.siteDetails.shareImageHint)}
                    onPick={(file) => void upload('share', file)}
                    wide
                />
                <ImagePicker
                    kind="icon"
                    url={images.icon}
                    label={t(transKeys.editor.siteDetails.icon)}
                    hint={t(transKeys.editor.siteDetails.iconHint)}
                    onPick={(file) => void upload('icon', file)}
                />
            </div>

            <div className="flex gap-2">
                <Button
                    variant="outline"
                    onClick={() => {
                        close();
                        void askAi(editorEngine, t(transKeys.editor.siteDetails.writePrompt));
                    }}
                >
                    <Icons.Sparkles className="mr-1.5 h-3.5 w-3.5" />
                    {t(transKeys.editor.siteDetails.writeForMe)}
                </Button>
                <Button className="flex-1" disabled={saving} onClick={() => void save()}>
                    {saving && <Icons.LoadingSpinner className="mr-2 h-4 w-4 animate-spin" />}
                    {editable ? t(transKeys.editor.siteDetails.save) : t(transKeys.editor.siteDetails.saveWithAi)}
                </Button>
            </div>
        </div>
    );
});

function Count({ value, hint }: { value: string; hint: number }) {
    return (
        <span className={value.length > hint ? 'text-mini text-amber-400' : 'text-mini text-foreground-tertiary'}>
            {value.length}/{hint}
        </span>
    );
}

function ImagePicker({
    kind,
    url,
    label,
    hint,
    onPick,
    wide = false,
}: {
    kind: SiteImageKind;
    url: string | null;
    label: string;
    hint: string;
    onPick: (file: File | undefined) => void;
    wide?: boolean;
}) {
    const input = useRef<HTMLInputElement>(null);
    return (
        <div className="flex flex-col gap-1.5">
            <span className="text-small text-foreground-primary">{label}</span>
            <button
                type="button"
                onClick={() => input.current?.click()}
                className={`flex items-center justify-center overflow-hidden rounded-md border border-dashed border-border bg-background-secondary hover:bg-background-active ${
                    wide ? 'aspect-[1200/630] w-full' : 'h-16 w-16'
                }`}
            >
                {url ? (
                    <img src={url} alt="" className="h-full w-full object-contain" />
                ) : (
                    <Icons.Upload className="h-4 w-4 text-foreground-tertiary" />
                )}
            </button>
            <span className="text-micro text-foreground-tertiary">{hint}</span>
            <input
                ref={input}
                type="file"
                accept={siteImageAccept(kind)}
                className="hidden"
                onChange={(e) => {
                    onPick(e.target.files?.[0]);
                    e.target.value = '';
                }}
            />
        </div>
    );
}
