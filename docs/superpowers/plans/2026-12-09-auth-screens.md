# Sign-in Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Expo app whose first screen signs users in with a phone number or email plus a 6-digit code (faked locally), keeps them signed in, and shows a placeholder home.

**Architecture:** Screens live in `app/` (Expo Router). All sign-in logic sits behind `src/services/auth.ts`, built on pure, unit-tested rules in `src/auth/`. The session is stored with `expo-secure-store` and exposed through a React context.

**Tech Stack:** Expo (latest SDK), React Native, TypeScript, Expo Router, expo-secure-store, @expo-google-fonts/ibm-plex-sans, @expo/vector-icons, Jest via jest-expo.

**Spec:** `docs/superpowers/specs/2026-12-09-auth-screens-design.md`

## Global Constraints

- Phone: `+91` fixed, 10 digits, first digit 6–9.
- Code: 6 digits; expires 5 min after sending; resend allowed 30 s after the last send; max 3 resends per 15 min (FR-1.4).
- Paste must work in the code boxes; never block it. Use `textContentType="oneTimeCode"` / `autoComplete="sms-otp"`.
- Colours only from `src/theme/tokens.ts`: background `#0F172A`, card `#192134`, primary `#1E40AF`, CTA `#059669` with text `#0F172A`, text `#FFFFFF`, muted `#94A3B8`, error `#F87171`, border `rgba(255,255,255,0.14)`.
- Font IBM Plex Sans 400/500. Touch targets ≥ 48dp. Vector icons only, no emoji.
- Copy in sentence case; buttons: "Get OTP", "Verify", "Resend code", "Log out".
- The fake code is printed with `console.log` only; never shown in the UI.

## Review Focus

1. A phone pasted as `+91 98765 43210` or `098765 43210` should be accepted and stored as `9876543210` → tested in Task 2.
2. A 6-digit code pasted into the first box (even with a space, `482 913`) fills all six boxes → handled in Task 5's `OtpInput`, checked manually.
3. Email with capitals or spaces (` Riya@Gmail.com `) is treated as `riya@gmail.com` → tested in Task 2.
4. Verifying a code for a different target than the one it was sent to fails with `no_code` → tested in Task 3.
5. Closing the app on the code screen must not leave the user signed in; the session is saved only after a successful verify → tested in Task 4 by checking `saveSession` is not called on failure.

---

### Task 1: Scaffold the app, theme and test runner

**Files:**
- Create: project scaffold at the repo root (`package.json`, `app.json`, `tsconfig.json`)
- Create: `app/_layout.tsx` (placeholder Stack), `app/index.tsx` (placeholder text)
- Create: `src/theme/tokens.ts`
- Create: `.gitignore` (Expo defaults)

**Interfaces:**
- Produces: `colors` (`background, card, primary, cta, onCta, text, muted, error, border`), `spacing` (`xs 4, sm 8, md 12, lg 16, xl 24, xxl 32`), `radius` (`md 10, lg 16`), `fonts` (`regular: 'IBMPlexSans_400Regular'`, `medium: 'IBMPlexSans_500Medium'`), `touchTarget = 48`, all exported from `src/theme/tokens.ts`.

- [ ] **Step 1:** `npx create-expo-app@latest . --template blank-typescript` (if it refuses because `docs/` exists, scaffold into `../scaffold-tmp` and move files in).
- [ ] **Step 2:** `npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar expo-secure-store expo-font @expo-google-fonts/ibm-plex-sans`
- [ ] **Step 3:** Set `"main": "expo-router/entry"` in `package.json`; add `"scheme": "upitracker"` and `"userInterfaceStyle": "dark"` in `app.json`; delete the template's `App.tsx` and `index.ts`.
- [ ] **Step 4:** `npx expo install jest-expo jest @types/jest -- --save-dev`; add `"test": "jest"` and `"jest": { "preset": "jest-expo" }` to `package.json`.
- [ ] **Step 5:** Write `src/theme/tokens.ts` with the values above.
- [ ] **Step 6:** Verify: `npx tsc --noEmit` → no errors; `npx expo start` → app loads in Expo Go showing the placeholder.
- [ ] **Step 7:** Commit `chore: scaffold Expo app with router, theme tokens and jest`.

### Task 2: Input validation

**Files:**
- Create: `src/auth/validation.ts`
- Test: `src/auth/__tests__/validation.test.ts`

**Interfaces:**
- Produces:
  - `type AuthTarget = { kind: 'phone'; value: string } | { kind: 'email'; value: string }` (phone value = 10 digits, email value = lower-cased, trimmed)
  - `normalizePhone(raw: string): string` — strips spaces, dashes, a leading `+91`, `91` (when 12 digits) or `0` (when 11 digits)
  - `isValidIndianMobile(digits: string): boolean` — **written by the user (Learn by Doing)**
  - `normalizeEmail(raw: string): string`, `isValidEmail(email: string): boolean`
  - `formatTarget(t: AuthTarget): string` → `"+91 98765 43210"` or the email

- [ ] **Step 1: Write the failing tests**

```ts
expect(normalizePhone('+91 98765 43210')).toBe('9876543210');
expect(normalizePhone('098765-43210')).toBe('9876543210');
expect(isValidIndianMobile('9876543210')).toBe(true);
expect(isValidIndianMobile('5876543210')).toBe(false); // starts with 5
expect(isValidIndianMobile('987654321')).toBe(false);  // 9 digits
expect(isValidIndianMobile('98765a3210')).toBe(false);
expect(normalizeEmail(' Riya@Gmail.com ')).toBe('riya@gmail.com');
expect(isValidEmail('riya@gmail.com')).toBe(true);
expect(isValidEmail('riya@gmail')).toBe(false);
expect(formatTarget({ kind: 'phone', value: '9876543210' })).toBe('+91 98765 43210');
```

- [ ] **Step 2:** `npm test -- validation` → FAIL (module missing).
- [ ] **Step 3:** Implement everything except `isValidIndianMobile`; leave it as a `TODO(human)` stub returning `false`.
- [ ] **Step 4:** User implements `isValidIndianMobile`.
- [ ] **Step 5:** `npm test -- validation` → all PASS.
- [ ] **Step 6:** Commit `feat: phone and email validation`.

### Task 3: OTP rules and fake auth service

**Files:**
- Create: `src/auth/otpRules.ts`, `src/services/auth.ts`
- Test: `src/auth/__tests__/otpRules.test.ts`, `src/services/__tests__/auth.test.ts`

**Interfaces:**
- Consumes: `AuthTarget` (Task 2).
- Produces:
  - `OTP_LENGTH = 6`, `CODE_TTL_MS = 300_000`, `RESEND_COOLDOWN_MS = 30_000`, `MAX_RESENDS = 3`, `RESEND_WINDOW_MS = 900_000`
  - `isExpired(sentAt: number, now: number): boolean`
  - `nextResendAt(sendTimes: number[], now: number): number` — earliest time a new send is allowed: the later of (last send + cooldown) and, when the sends inside the window already number `1 + MAX_RESENDS`, (the oldest send in the window + window)
  - `createAuthService(deps?: { now?: () => number; random?: () => number; log?: (msg: string) => void })` returning `{ sendOtp, verifyOtp }`
  - `sendOtp(target: AuthTarget): Promise<{ ok: true; expiresAt: number; resendAt: number } | { ok: false; reason: 'rate_limited'; retryAt: number }>`
  - `verifyOtp(target: AuthTarget, code: string): Promise<{ ok: true } | { ok: false; reason: 'wrong_code' | 'expired' | 'no_code' }>`
  - default export `authService = createAuthService()`

- [ ] **Step 1: Write the failing tests** (inject a fake clock)

```ts
expect(isExpired(0, 299_999)).toBe(false);
expect(isExpired(0, 300_000)).toBe(true);
expect(nextResendAt([0], 10_000)).toBe(30_000);
expect(nextResendAt([0, 30_000, 60_000, 90_000], 120_000)).toBe(900_000); // 1 send + 3 resends used
// service
const s = createAuthService({ now: () => t, random: () => 0.482913, log: () => {} });
// first send ok; code is '482913'; verify('482913') → { ok: true }
// verify('000000') → wrong_code; verify after t += 300_000 → expired
// verify for an email target that was never sent → no_code
// second send at t+10s → { ok:false, reason:'rate_limited', retryAt: t0 + 30_000 }
// a code is single-use: a second verify of the same code → no_code
```

- [ ] **Step 2:** `npm test -- otpRules auth` → FAIL.
- [ ] **Step 3:** Implement. Code = `String(Math.floor(random() * 1_000_000)).padStart(6, '0')`. Codes are keyed by `${kind}:${value}`; a new send replaces the old code; the code is printed as `[DEV] OTP for <formatTarget>: <code>`; add a 600 ms delay to the async functions so loading states are visible.
- [ ] **Step 4:** `npm test` → all PASS.
- [ ] **Step 5:** Commit `feat: OTP rules and fake auth service`.

### Task 4: Session storage and context

**Files:**
- Create: `src/services/session.ts`, `src/auth/SessionContext.tsx`
- Test: `src/auth/__tests__/SessionContext.test.tsx`

**Interfaces:**
- Consumes: `AuthTarget`, `authService` (Tasks 2–3).
- Produces:
  - `type Session = { target: AuthTarget; signedInAt: number }`
  - `saveSession(s: Session): Promise<void>`, `loadSession(): Promise<Session | null>`, `clearSession(): Promise<void>` (key `upi_tracker_session`, JSON in SecureStore; bad JSON → `null`)
  - `<SessionProvider>`; `useSession(): { session: Session | null; isLoading: boolean; signIn(target, code): Promise<VerifyResult>; signOut(): Promise<void> }` — `signIn` calls `verifyOtp` and saves the session only when `ok`

- [ ] **Step 1:** Failing tests with `expo-secure-store` mocked: a failed `signIn` leaves `session` null and never calls `saveSession`; a successful one sets `session` and saves it; `signOut` clears both; corrupt stored JSON loads as `null`.
- [ ] **Step 2:** `npm test -- SessionContext` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: persistent session`.

### Task 5: Screens and components

**Files:**
- Create: `src/components/TextField.tsx`, `PrimaryButton.tsx`, `SegmentedTabs.tsx`, `OtpInput.tsx`
- Create: `app/_layout.tsx` (fonts + `SessionProvider` + Stack, header hidden), `app/index.tsx` (redirect: session → `/home`, else `/sign-in`), `app/sign-in.tsx`, `app/verify.tsx` (params `kind`, `value`), `app/home.tsx`

**Interfaces:**
- Consumes: tokens, validation, `authService`, `useSession`.
- Produces:
  - `TextField({ label, value, onChangeText, error?, prefix?, keyboardType, autoComplete, textContentType })` — visible label, error text under the field with an alert icon
  - `PrimaryButton({ title, onPress, loading?, disabled? })` — CTA colours, min height 48, `accessibilityRole="button"`, shows a spinner when loading
  - `SegmentedTabs({ options: string[], selected: number, onChange })` — `accessibilityRole="tab"` with selected state
  - `OtpInput({ value, onChange, length = 6, error? })` — one hidden `TextInput` (`maxLength` 6, number pad, `autoComplete="sms-otp"`, `textContentType="oneTimeCode"`) drawn as six boxes; pasted text is reduced to digits; the box at the cursor has a white 2px border

- [ ] **Step 1:** Build the components and screens to match the approved mockup (sign-in: logo tile, "Track every rupee", subtitle, Phone/Email tabs, field, "Get OTP", terms line; verify: "Change number" or "Change email" back link, "Enter the code", "Sent to …", OtpInput, resend countdown, "Verify", "Code expires in 5 minutes"; home: "Signed in as …", "Log out").
- [ ] **Step 2:** Error copy: invalid phone → "Enter a 10-digit mobile number starting with 6–9"; invalid email → "Enter a full email, like name@gmail.com"; wrong code → "That code doesn't match. Try again."; expired → "This code has expired. Resend a new one."; rate limited → "Too many tries. Try again at <time>."
- [ ] **Step 3:** Wrap screens in `SafeAreaView` + `KeyboardAvoidingView` (`behavior="height"` on Android); validate on blur and on submit; keep typed values after errors.
- [ ] **Step 4:** Verify: `npx tsc --noEmit` clean; `npm test` passes; in Expo Go on the user's phone: phone flow, email flow, wrong code, paste a code, resend timer, close and reopen the app (still signed in), log out.
- [ ] **Step 5:** Commit `feat: sign-in, code and home screens`.

### Task 6: Learning docs

**Files:**
- Create: `README.md` (how to run), `LEARNING_HANDBOOK.md`, `AI_GLOSSARY.md`, `ARCHITECTURE_DECISIONS.md`, `SYSTEM_ARCHITECTURE.md`, `BUILD_LOG.md`, `CONCEPT_CHECKPOINTS.md`

- [ ] **Step 1:** Write entries for this phase only: concepts (Expo Router, OTP/passwordless auth, SecureStore, React context, dependency injection for testing), ADRs (Expo Router, fake auth seam, OTP over password), status marks ✅/📘/🗓️, checkpoint questions without solutions.
- [ ] **Step 2:** Commit `docs: learning docs for phase 1 (sign-in)`.
