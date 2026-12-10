import { createAuthService } from '../auth';
import type { AuthTarget } from '../../auth/validation';

const phone: AuthTarget = { kind: 'phone', value: '9876543210' };
const email: AuthTarget = { kind: 'email', value: 'riya@gmail.com' };

function setup() {
  const state = { t: 1_000_000 };
  const log = jest.fn();
  const service = createAuthService({
    now: () => state.t,
    random: () => 0.482913,
    log,
    delayMs: 0,
  });
  return { state, log, service };
}

describe('auth service', () => {
  it('sends a code, logs it, and verifies it', async () => {
    const { state, log, service } = setup();
    const t0 = state.t;
    const sent = await service.sendOtp(phone);
    expect(sent).toEqual({ ok: true, expiresAt: t0 + 300_000, resendAt: t0 + 30_000 });
    expect(log).toHaveBeenCalledWith('[DEV] OTP for +91 98765 43210: 482913');
    expect(await service.verifyOtp(phone, '482913')).toEqual({ ok: true });
  });

  it('rejects a wrong code but keeps the real code valid', async () => {
    const { service } = setup();
    await service.sendOtp(phone);
    expect(await service.verifyOtp(phone, '000000')).toEqual({ ok: false, reason: 'wrong_code' });
    expect(await service.verifyOtp(phone, '482913')).toEqual({ ok: true });
  });

  it('reports expired after the TTL', async () => {
    const { state, service } = setup();
    await service.sendOtp(phone);
    state.t += 300_000;
    expect(await service.verifyOtp(phone, '482913')).toEqual({ ok: false, reason: 'expired' });
  });

  it('reports no_code for a target that was never sent', async () => {
    const { service } = setup();
    await service.sendOtp(phone);
    expect(await service.verifyOtp(email, '482913')).toEqual({ ok: false, reason: 'no_code' });
  });

  it('rate limits a second send within the cooldown', async () => {
    const { state, service } = setup();
    const t0 = state.t;
    await service.sendOtp(phone);
    state.t += 10_000;
    expect(await service.sendOtp(phone)).toEqual({
      ok: false,
      reason: 'rate_limited',
      kind: 'cooldown',
      retryAt: t0 + 30_000,
      codeValid: true,
    });
  });

  it('allows a resend after the cooldown', async () => {
    const { state, service } = setup();
    await service.sendOtp(phone);
    state.t += 30_000;
    const again = await service.sendOtp(phone);
    expect(again.ok).toBe(true);
  });

  it('blocks after 1 + 3 sends within the window until the window frees up', async () => {
    const { state, service } = setup();
    const t0 = state.t;
    for (let i = 0; i < 4; i++) {
      expect((await service.sendOtp(phone)).ok).toBe(true);
      state.t += 30_000;
    }
    expect(await service.sendOtp(phone)).toEqual({
      ok: false,
      reason: 'rate_limited',
      kind: 'limit',
      retryAt: t0 + 900_000,
      codeValid: true,
    });
    state.t = t0 + 900_000;
    expect((await service.sendOtp(phone)).ok).toBe(true);
  });

  it('reports codeValid false when the limited code has expired', async () => {
    const { state, service } = setup();
    const t0 = state.t;
    for (let i = 0; i < 4; i++) {
      await service.sendOtp(phone);
      state.t += 30_000;
    }
    // Last send was at t0 + 90 s, so it expired at t0 + 390 s; still inside the 15 min window.
    state.t = t0 + 400_000;
    expect(await service.sendOtp(phone)).toEqual({
      ok: false,
      reason: 'rate_limited',
      kind: 'limit',
      retryAt: t0 + 900_000,
      codeValid: false,
    });
  });

  it('refuses to be created in a release build', () => {
    const g = globalThis as { __DEV__?: boolean };
    const original = g.__DEV__;
    g.__DEV__ = false;
    try {
      expect(() => createAuthService()).toThrow('Fake auth service must not run in a release build');
    } finally {
      g.__DEV__ = original;
    }
  });

  it('treats a code as single use', async () => {
    const { service } = setup();
    await service.sendOtp(phone);
    expect(await service.verifyOtp(phone, '482913')).toEqual({ ok: true });
    expect(await service.verifyOtp(phone, '482913')).toEqual({ ok: false, reason: 'no_code' });
  });

  it('replaces the old code on a new send', async () => {
    const state = { t: 1_000_000 };
    const values = [0.111111, 0.222222];
    const service = createAuthService({
      now: () => state.t,
      random: () => values.shift() as number,
      log: () => {},
      delayMs: 0,
    });
    await service.sendOtp(phone);
    state.t += 30_000;
    await service.sendOtp(phone);
    expect(await service.verifyOtp(phone, '111111')).toEqual({ ok: false, reason: 'wrong_code' });
    expect(await service.verifyOtp(phone, '222222')).toEqual({ ok: true });
  });
});
