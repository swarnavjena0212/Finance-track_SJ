export const OTP_LENGTH = 6;
export const CODE_TTL_MS = 300_000;
export const RESEND_COOLDOWN_MS = 30_000;
export const MAX_RESENDS = 3;
export const RESEND_WINDOW_MS = 900_000;

export function isExpired(sentAt: number, now: number): boolean {
  return now - sentAt >= CODE_TTL_MS;
}

/**
 * Earliest time a new code may be sent: the later of (last send + cooldown) and,
 * when the sends inside the window already number 1 + MAX_RESENDS,
 * (oldest send in the window + window). With no sends, returns `now`.
 */
export function nextResendAt(sendTimes: number[], now: number): number {
  const inWindow = sendTimes.filter((t) => now - t < RESEND_WINDOW_MS);
  if (inWindow.length === 0) {
    return now;
  }
  const last = Math.max(...inWindow);
  let next = last + RESEND_COOLDOWN_MS;
  if (inWindow.length >= 1 + MAX_RESENDS) {
    next = Math.max(next, Math.min(...inWindow) + RESEND_WINDOW_MS);
  }
  return next;
}
