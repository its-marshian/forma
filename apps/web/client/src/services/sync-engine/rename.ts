/**
 * The sandbox's rename, if this watcher event is one: `{ from, to }`, else null.
 *
 * CodeSandbox reported a rename as a 'change' with exactly two paths. Lathe's agent instead groups
 * every file that changed within a short window into one event, so two files saved together (say
 * a layout and a page) also arrive as a 'change' with two paths. Treating that as a rename moved
 * one file onto the other and deleted the first. It is only a rename if the first file is gone.
 */
export async function detectRename(
    event: { type: string; paths: string[] },
    existsInSandbox: (path: string) => Promise<boolean>,
): Promise<{ from: string; to: string } | null> {
    if (event.type !== 'change' || event.paths.length !== 2) return null;
    const [from, to] = event.paths;
    if (!from || !to || from === to) return null;
    if (await existsInSandbox(from)) return null;
    if (!(await existsInSandbox(to))) return null;
    return { from, to };
}
