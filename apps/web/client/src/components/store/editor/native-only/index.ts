import { RouterType } from '@onlook/models';
import { makeAutoObservable, runInAction } from 'mobx';
import { findNativeOnlyImports, isAppSourceFile, type NativeOnlyUse } from '@/utils/native-only';
import type { EditorEngine } from '../engine';

/** Don't read huge projects file by file; past this the scan reads only the first files. */
const MAX_FILES = 400;

/**
 * In mobile apps: which phone-only modules (maps, secure storage, Bluetooth…) the app imports,
 * so phone screens can say that the canvas can't show them and Expo Go can. Rescanned with the
 * pages (on load and after every AI change).
 */
export class NativeOnlyManager {
    uses: NativeOnlyUse[] = [];
    private scanning = false;

    constructor(private editorEngine: EditorEngine) {
        makeAutoObservable<NativeOnlyManager, 'scanning'>(this, { scanning: false });
    }

    async scan() {
        const sandbox = this.editorEngine.activeSandbox;
        if (sandbox.routerConfig?.type !== RouterType.EXPO) {
            if (this.uses.length) this.clear();
            return;
        }
        if (this.scanning) return;
        this.scanning = true;
        try {
            const paths = (await sandbox.listAllFiles())
                .filter((entry) => entry.type === 'file' && isAppSourceFile(entry.path))
                .map((entry) => entry.path)
                .slice(0, MAX_FILES);
            const files = await Promise.all(
                paths.map(async (path) => {
                    const content = await sandbox.readFile(path).catch(() => '');
                    return { path: path.replace(/^\/+/, ''), content: typeof content === 'string' ? content : '' };
                }),
            );
            const uses = findNativeOnlyImports(files);
            runInAction(() => {
                this.uses = uses;
            });
        } catch (error) {
            console.warn('Failed to look for phone-only modules', error);
        } finally {
            this.scanning = false;
        }
    }

    clear() {
        this.uses = [];
    }
}
