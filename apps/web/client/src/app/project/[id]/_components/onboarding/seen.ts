/** Remembers, per browser, which first-run tour and tips were already shown (plan 2B item 9). */

const KEY = 'lathe_onboarding_seen';

function read(): string[] {
    if (typeof window === 'undefined') return [];
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
        return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
        return [];
    }
}

export function hasSeen(id: string): boolean {
    return read().includes(id);
}

export function markSeen(id: string): void {
    if (typeof window === 'undefined') return;
    const seen = read();
    if (seen.includes(id)) return;
    window.localStorage.setItem(KEY, JSON.stringify([...seen, id]));
}
