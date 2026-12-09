import { formatTarget, type AuthTarget } from '../auth/validation';
import {
  CODE_TTL_MS,
  MAX_RESENDS,
  OTP_LENGTH,
  RESEND_WINDOW_MS,
  isExpired,
  nextResendAt,
} from '../auth/otpRules';

export type SendResult =
  | { ok: true; expiresAt: number; resendAt: number }
  | {
      ok: false;
      reason: 'rate_limited';
      /** 'cooldown' = the 30 s wait; 'limit' = the 1 + MAX_RESENDS sends per window cap. */
      kind: 'cooldown' | 'limit';
      retryAt: number;
      /** True when a code exists for this target and has not expired. */
      codeValid: boolean;
    };

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: 'wrong_code' | 'expired' | 'no_code' };

type Deps = {
  now?: () => number;
  random?: () => number;
  log?: (msg: string) => void;
  delayMs?: number;
};

type TargetState = { code?: string; sentAt?: number; sendTimes: number[] };

export function createAuthService(deps: Deps = {}) {
  // The fake service prints codes to the console; it must never ship.
  if (!__DEV__) {
    throw new Error('Fake auth service must not run in a release build');
  }
  const now = deps.now ?? Date.now;
  const random = deps.random ?? Math.random;
  const log = deps.log ?? console.log;
  const delayMs = deps.delayMs ?? 600;
  const states = new Map<string, TargetState>();

  const keyOf = (t: AuthTarget) => `${t.kind}:${t.value}`;
  const wait = () => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

  async function sendOtp(target: AuthTarget): Promise<SendResult> {
    await wait();
    const key = keyOf(target);
    const at = now();
    const state = states.get(key) ?? { sendTimes: [] };
    state.sendTimes = state.sendTimes.filter((t) => at - t < RESEND_WINDOW_MS);

    const retryAt = nextResendAt(state.sendTimes, at);
    if (retryAt > at) {
      states.set(key, state);
      const codeValid =
        state.code !== undefined && state.sentAt !== undefined && !isExpired(state.sentAt, at);
      const kind = state.sendTimes.length >= 1 + MAX_RESENDS ? 'limit' : 'cooldown';
      return { ok: false, reason: 'rate_limited', kind, retryAt, codeValid };
    }

    const code = String(Math.floor(random() * 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
    state.sendTimes.push(at);
    state.code = code;
    state.sentAt = at;
    states.set(key, state);
    log(`[DEV] OTP for ${formatTarget(target)}: ${code}`);
    return {
      ok: true,
      expiresAt: at + CODE_TTL_MS,
      resendAt: nextResendAt(state.sendTimes, at),
    };
  }

  async function verifyOtp(target: AuthTarget, code: string): Promise<VerifyResult> {
    await wait();
    const key = keyOf(target);
    const state = states.get(key);
    if (!state || state.code === undefined || state.sentAt === undefined) {
      return { ok: false, reason: 'no_code' };
    }
    if (isExpired(state.sentAt, now())) {
      return { ok: false, reason: 'expired' };
    }
    if (code !== state.code) {
      return { ok: false, reason: 'wrong_code' };
    }
    state.code = undefined;
    state.sentAt = undefined;
    return { ok: true };
  }

  return { sendOtp, verifyOtp };
}

export const authService = createAuthService();
export default authService;
