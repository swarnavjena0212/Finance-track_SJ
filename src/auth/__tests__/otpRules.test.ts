import {
  CODE_TTL_MS,
  MAX_RESENDS,
  OTP_LENGTH,
  RESEND_COOLDOWN_MS,
  RESEND_WINDOW_MS,
  isExpired,
  nextResendAt,
} from '../otpRules';

describe('otp constants', () => {
  it('uses the spec values', () => {
    expect(OTP_LENGTH).toBe(6);
    expect(CODE_TTL_MS).toBe(300_000);
    expect(RESEND_COOLDOWN_MS).toBe(30_000);
    expect(MAX_RESENDS).toBe(3);
    expect(RESEND_WINDOW_MS).toBe(900_000);
  });
});

describe('isExpired', () => {
  it('is false just before the TTL and true at the TTL', () => {
    expect(isExpired(0, 299_999)).toBe(false);
    expect(isExpired(0, 300_000)).toBe(true);
  });
});

describe('nextResendAt', () => {
  it('returns now when nothing has been sent', () => {
    expect(nextResendAt([], 5_000)).toBe(5_000);
  });
  it('enforces the cooldown after the last send', () => {
    expect(nextResendAt([0], 10_000)).toBe(30_000);
  });
  it('blocks until the oldest send leaves the window once 1 + MAX_RESENDS sends are used', () => {
    expect(nextResendAt([0, 30_000, 60_000, 90_000], 120_000)).toBe(900_000);
  });
  it('allows a fourth send (third resend) while under the limit', () => {
    expect(nextResendAt([0, 30_000, 60_000], 100_000)).toBe(90_000);
  });
});
