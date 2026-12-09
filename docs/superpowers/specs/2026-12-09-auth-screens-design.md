# Design: Sign-in screens (phone or email + 6-digit OTP)

Date: 2026-12-09 · Status: approved by Swarnav · Size: small feature (short design)

## Intent and why

First piece of the UPI Expense Tracker (see the PRD, FR-1.1, FR-1.4, FR-1.5). Users
sign in without a password: they prove they own a mobile number or an email address
by typing a 6-digit code sent to it. The project is also a learning vehicle, so the
build stays small and every part gets explained.

## Goals

- One sign-in screen with a **Phone / Email** switch. The same screen serves sign up and
  log in (new vs returning users is decided later, at profile setup).
- Phone: Indian mobile, `+91` fixed, 10 digits starting 6–9.
- Email: basic format check.
- One **code screen** for both: 6 boxes, auto-advance, backspace goes back, paste and
  Android SMS autofill allowed, resend after 30 s, code expires after 5 min,
  max 3 resends per 15 min (FR-1.4).
- Session survives app restarts (FR-1.5); a placeholder home screen shows who is signed in
  and has a Log out button.

## Non-goals (this step)

Real SMS or email delivery, Google sign-in (FR-1.2), PIN or fingerprint lock (FR-1.3),
profile setup, Terms and Privacy pages (text only, no links yet), light mode.

## Anti-goals

- Blocking paste in the code boxes (WCAG 2.2 accessible authentication).
- Screens that talk to an auth provider directly: all auth goes through one module.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| A. Phone + OTP only | Matches PRD; one channel | Extended by B-1 |
| B-1. Phone **or** email, both OTP | Reuses the code screen; email codes are free to send later | **Chosen** |
| B-2. Email + password | Extra screens (signup, login, forgot password), password storage | Rejected: against PRD, more to secure |
| C. OTP plus password backup | About double the work | Rejected |

## How (decided)

- **Stack:** Expo (latest SDK) + TypeScript + Expo Router (file-based screens in `app/`).
- **Fake auth:** `src/services/auth.ts` exposes `sendOtp(target)` and `verifyOtp(target, code)`.
  For now it generates a random code and logs it to the dev console. Real Supabase or
  Firebase replaces only this file later.
- **Session:** stored with `expo-secure-store` (encrypted on the device).
- **Visual system (from UI/UX Pro Max, "personal finance tracker" palette):** dark theme,
  background `#0F172A`, card `#192134`, primary blue `#1E40AF`, CTA green `#059669` with
  dark text `#0F172A` (4.7:1; white would be 3.8:1 and fail), muted text `#94A3B8`,
  error `#F87171`. Font: IBM Plex Sans (the tool's first pick, Caveat, was rejected as
  unfit for a finance app).
- **UX rules:** visible labels, error under the field, keyboard type per field,
  `KeyboardAvoidingView`, touch targets ≥ 48dp, vector icons only, accessibility labels.
- **Testing:** Jest (`jest-expo`) unit tests for validation and the OTP rules; manual run
  on the user's Android phone in Expo Go.
- **Learning:** the user writes the phone-number validation function (Learn by Doing).

## Left to the builder

File layout inside `src/`, component split, exact spacing values.
