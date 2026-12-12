/** How often the open editor reports that its sandbox is in use. */
export const SANDBOX_HEARTBEAT_MS = 60_000;

/**
 * A heartbeat this long after the previous one starts a new session instead of extending it
 * (missed beats from a sleeping laptop or a dropped connection aren't counted as use).
 */
export const SANDBOX_SESSION_GAP_MS = 3 * SANDBOX_HEARTBEAT_MS;

/** Daytona stops an idle sandbox after this long (`autoStopInterval`); reports add it per session. */
export const SANDBOX_IDLE_TAIL_MS = 15 * 60_000;

/** Whether a heartbeat at `now` continues the session last seen at `lastSeenAt`. */
export function continuesSession(lastSeenAt: Date | null | undefined, now: Date): boolean {
    if (!lastSeenAt) return false;
    const gap = now.getTime() - lastSeenAt.getTime();
    return gap >= 0 && gap <= SANDBOX_SESSION_GAP_MS;
}

/** Billable running time of sessions: their length plus the idle time before auto-stop. */
export function billableSandboxMs(sessions: { startedAt: Date; lastSeenAt: Date }[]): number {
    return sessions.reduce(
        (total, s) => total + Math.max(0, s.lastSeenAt.getTime() - s.startedAt.getTime()) + SANDBOX_IDLE_TAIL_MS,
        0,
    );
}
