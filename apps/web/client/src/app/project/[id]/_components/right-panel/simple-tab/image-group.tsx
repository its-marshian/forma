import { useEditorEngine } from '@/components/store/editor';
import { setJsxAttributes } from '@/components/store/editor/code/attributes';
import { transKeys } from '@/i18n/keys';
import { DEFAULT_IMAGE_DIRECTORY } from '@onlook/constants';
import { useDirectory, useFile } from '@onlook/file-system/hooks';
import type { DomElement } from '@onlook/models';
import { Icons } from '@onlook/ui/icons';
import { toast } from '@onlook/ui/sonner';
import { isImageFile, sanitizeFilename } from '@onlook/utility';
import { observer } from 'mobx-react-lite';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { askAi, Group } from './shared';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function Thumbnail({ projectId, branchId, path, name, onPick }: {
    projectId: string;
    branchId: string;
    path: string;
    name: string;
    onPick: () => void;
}) {
    const { content } = useFile(projectId, branchId, path);
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!content) {
            setUrl(null);
            return;
        }
        if (typeof content === 'string') {
            setUrl(name.toLowerCase().endsWith('.svg') ? `data:image/svg+xml;utf8,${encodeURIComponent(content)}` : null);
            return;
        }
        const objectUrl = URL.createObjectURL(new Blob([content as BlobPart]));
        setUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [content, name]);

    return (
        <button
            type="button"
            title={name}
            aria-label={name}
            onClick={onPick}
            className="aspect-square overflow-hidden rounded-md border border-border bg-foreground-tertiary/20 p-1 hover:border-straw-400"
        >
            {url && <img src={url} alt="" className="h-full w-full object-contain" />}
        </button>
    );
}

/** Replace an image: upload a new one or pick one the site already has (plan 2B item 3). */
export const ImageGroup = observer(({ element }: { element: DomElement }) => {
    const t = useTranslations();
    const editorEngine = useEditorEngine();
    const fileInput = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const projectId = editorEngine.projectId;
    const branchId = editorEngine.branches.activeBranch.id;
    const { entries } = useDirectory(projectId, branchId, DEFAULT_IMAGE_DIRECTORY);
    const images = entries.filter((entry) => !entry.isDirectory && isImageFile(entry.name));

    const replaceWith = async (fileName: string) => {
        const src = `/${fileName}`;
        setBusy(true);
        try {
            const written = await setJsxAttributes(editorEngine, element, { src });
            if (written) {
                toast.success(t(transKeys.editor.simple.image.replaced));
            } else {
                // The image is chosen in code (an import or a variable): let the AI make the change.
                toast(t(transKeys.editor.simple.image.computed));
                await askAi(editorEngine, t(transKeys.editor.simple.image.aiPrompt, { file: src }));
            }
        } catch (error) {
            console.error('Failed to replace image', error);
            toast.error(t(transKeys.editor.simple.image.failed));
        } finally {
            setBusy(false);
        }
    };

    const upload = async (file: File | undefined) => {
        if (!file) return;
        if (!file.type.startsWith('image/') || !isImageFile(file.name)) {
            toast.error(t(transKeys.editor.simple.image.notImage));
            return;
        }
        if (file.size > MAX_IMAGE_BYTES) {
            toast.error(t(transKeys.editor.simple.image.tooLarge));
            return;
        }
        setBusy(true);
        try {
            const name = sanitizeFilename(file.name);
            await editorEngine.fileSystem.writeFile(
                `${DEFAULT_IMAGE_DIRECTORY}/${name}`,
                new Uint8Array(await file.arrayBuffer()),
            );
            await replaceWith(name);
        } catch (error) {
            console.error('Failed to upload image', error);
            toast.error(t(transKeys.editor.simple.image.failed));
            setBusy(false);
        }
    };

    return (
        <Group title={t(transKeys.editor.simple.image.title)}>
            <button
                type="button"
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                className="flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background-secondary text-mini font-medium text-foreground-primary hover:bg-background-active disabled:opacity-60"
            >
                {busy ? <Icons.LoadingSpinner className="h-3.5 w-3.5 animate-spin" /> : <Icons.Upload className="h-3.5 w-3.5" />}
                {busy ? t(transKeys.editor.simple.image.uploading) : t(transKeys.editor.simple.image.upload)}
            </button>
            <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    void upload(e.target.files?.[0]);
                    e.target.value = '';
                }}
            />
            <p className="pt-1 text-mini text-foreground-secondary">{t(transKeys.editor.simple.image.yourImages)}</p>
            {images.length === 0 ? (
                <p className="text-micro text-foreground-tertiary">{t(transKeys.editor.simple.image.noImages)}</p>
            ) : (
                <div className="grid grid-cols-6 gap-1.5">
                    {images.map((image) => (
                        <Thumbnail
                            key={image.path}
                            projectId={projectId}
                            branchId={branchId}
                            path={image.path}
                            name={image.name}
                            onPick={() => void replaceWith(image.name)}
                        />
                    ))}
                </div>
            )}
        </Group>
    );
});
