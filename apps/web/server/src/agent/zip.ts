import { randomBytes } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { prepareForExport } from './export-clean';

/** Folders left out of downloads: dependencies, build output and VCS data the user can regenerate. */
export const DOWNLOAD_EXCLUDES = new Set(['node_modules', '.next', '.turbo', '.cache', '.git', '.expo', 'dist']);

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(data: Uint8Array): number {
    let crc = 0xffffffff;
    for (const byte of data) {
        crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date: Date): { time: number; date: number } {
    const year = Math.max(date.getFullYear(), 1980);
    return {
        time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
        date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
    };
}

export interface ZipEntry {
    /** Path inside the archive, with forward slashes. */
    name: string;
    data: Uint8Array;
    modified: Date;
}

/** Build a standard (non-zip64) zip archive, deflating each file. */
export function createZip(entries: ZipEntry[]): Buffer {
    const locals: Buffer[] = [];
    const centrals: Buffer[] = [];
    let offset = 0;

    for (const entry of entries) {
        const name = Buffer.from(entry.name, 'utf8');
        const crc = crc32(entry.data);
        const deflated = deflateRawSync(entry.data);
        // Keep small or incompressible files stored, so the archive never grows.
        const useDeflate = deflated.length < entry.data.length;
        const body = useDeflate ? deflated : Buffer.from(entry.data);
        const method = useDeflate ? 8 : 0;
        const { time, date } = dosDateTime(entry.modified);

        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4); // version needed
        local.writeUInt16LE(0x0800, 6); // UTF-8 names
        local.writeUInt16LE(method, 8);
        local.writeUInt16LE(time, 10);
        local.writeUInt16LE(date, 12);
        local.writeUInt32LE(crc, 14);
        local.writeUInt32LE(body.length, 18);
        local.writeUInt32LE(entry.data.length, 22);
        local.writeUInt16LE(name.length, 26);
        local.writeUInt16LE(0, 28);
        locals.push(local, name, body);

        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(0x031e, 4); // made by: Unix, v3.0
        central.writeUInt16LE(20, 6);
        central.writeUInt16LE(0x0800, 8);
        central.writeUInt16LE(method, 10);
        central.writeUInt16LE(time, 12);
        central.writeUInt16LE(date, 14);
        central.writeUInt32LE(crc, 16);
        central.writeUInt32LE(body.length, 20);
        central.writeUInt32LE(entry.data.length, 24);
        central.writeUInt16LE(name.length, 28);
        central.writeUInt32LE((0o100644 << 16) >>> 0, 38); // regular file, rw-r--r--
        central.writeUInt32LE(offset, 42);
        centrals.push(central, name);

        offset += local.length + name.length + body.length;
    }

    if (entries.length > 0xffff || offset > 0xffffffff) {
        throw new Error('Project is too large to download as a zip');
    }
    const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(entries.length, 8);
    end.writeUInt16LE(entries.length, 10);
    end.writeUInt32LE(centralSize, 12);
    end.writeUInt32LE(offset, 16);
    return Buffer.concat([...locals, ...centrals, end]);
}

/**
 * Zip a directory (skipping `DOWNLOAD_EXCLUDES` and symlinks), with Lathe's editor plumbing taken
 * out (`prepareForExport`). Paths in the archive are relative to `root`.
 */
export async function zipDirectory(root: string): Promise<Buffer> {
    const entries: ZipEntry[] = [];
    const walk = async (dir: string) => {
        for (const dirent of await readdir(dir, { withFileTypes: true })) {
            const absolute = path.join(dir, dirent.name);
            if (dirent.isDirectory()) {
                if (!DOWNLOAD_EXCLUDES.has(dirent.name)) {
                    await walk(absolute);
                }
            } else if (dirent.isFile()) {
                const name = path.relative(root, absolute).split(path.sep).join('/');
                const [raw, info] = await Promise.all([readFile(absolute), stat(absolute)]);
                const data = prepareForExport(name, raw);
                if (data) entries.push({ name, data, modified: info.mtime });
            }
        }
    };
    await walk(root);
    return createZip(entries);
}

const TICKET_TTL_MS = 60_000;

/**
 * One-time download links. The editor asks for a ticket over the authenticated tRPC connection,
 * then opens `/download/<ticket>` in a new tab, so the agent token never appears in a URL.
 */
export class DownloadTickets {
    private readonly tickets = new Map<string, { absolutePath: string; expires: number }>();

    issue(absolutePath: string): string {
        this.prune();
        const ticket = randomBytes(24).toString('hex');
        this.tickets.set(ticket, { absolutePath, expires: Date.now() + TICKET_TTL_MS });
        return ticket;
    }

    /** Returns the path for a valid ticket and invalidates it; `null` if unknown or expired. */
    redeem(ticket: string): string | null {
        this.prune();
        const entry = this.tickets.get(ticket);
        this.tickets.delete(ticket);
        return entry ? entry.absolutePath : null;
    }

    private prune() {
        const now = Date.now();
        for (const [ticket, entry] of this.tickets) {
            if (entry.expires <= now) {
                this.tickets.delete(ticket);
            }
        }
    }
}
