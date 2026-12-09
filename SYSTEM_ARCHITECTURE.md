# System Architecture (Phase 1)

The app is built in layers. Roughly, each layer calls the ones below it, with shortcuts: screens call `authService.sendOtp` directly, and use the session context for sign-in and sign-out (`signIn`/`signOut`). Keeping the pieces separate keeps each one small and easy to test or replace.

| Layer | Files | Job |
|---|---|---|
| 1. Screens | `app/*.tsx` | What the user sees; handle taps; decide where to navigate |
| 2. Components | `src/components/*` | Reusable UI pieces with no auth knowledge |
| 3. Session context | `src/auth/SessionContext.tsx` | Holds "who is signed in" for every screen (`useSession`) |
| 4. Services | `src/services/auth.ts`, `src/services/session.ts` | Talk to the outside: fake auth, device storage |
| 5. Rules / validation | `src/auth/otpRules.ts`, `src/auth/validation.ts` | Pure functions: no screens, no storage, easy to test |
| 6. Storage | SecureStore (phone) / localStorage (web) | Where the session physically lives |

Side files: `src/theme/tokens.ts` (colours etc.), `src/utils/time.ts` (clock/countdown text).

```mermaid
flowchart TD
  subgraph Screens["Screens (app/)"]
    IDX[index.tsx]
    SI[sign-in.tsx]
    VF[verify.tsx]
    HM[home.tsx]
  end
  COMP[Components<br/>TextField, OtpInput, PrimaryButton, ...]
  CTX[SessionContext<br/>SessionProvider / useSession]
  AUTH[services/auth.ts<br/>sendOtp, verifyOtp]
  SESS[services/session.ts<br/>save / load / clear]
  RULES[Rules<br/>validation.ts, otpRules.ts]
  STORE[(SecureStore on phone<br/>localStorage on web)]

  IDX --> CTX
  SI --> COMP
  VF --> COMP
  SI --> RULES
  SI --> CTX
  SI --> AUTH
  VF --> AUTH
  VF --> CTX
  HM --> CTX
  CTX --> AUTH
  CTX --> SESS
  AUTH --> RULES
  SESS --> STORE
```

## Sign-in data flow, step by step

1. **App starts.** `app/_layout.tsx` loads the fonts and wraps everything in `SessionProvider`. The provider starts `loadSession()` in the background; `isLoading` is true meanwhile.
2. **Route choice.** `app/index.tsx` shows a spinner while loading, then redirects to `/home` if there is a session, otherwise `/sign-in`.
3. **Type a number.** On `sign-in.tsx` the user picks Phone or Email and types. The text is held in screen state.
4. **Normalize and validate.** Tapping "Get OTP" runs `normalizePhone` (strip spaces, `+91`, leading `0`) then `isValidIndianMobile` (10 digits, first 6-9). Email: `normalizeEmail` (trim, lowercase) then `isValidEmail`. Invalid: show the error under the field and stop.
5. **sendOtp.** The screen builds an `AuthTarget` (`{kind, value}`) and calls `authService.sendOtp`. The service checks `nextResendAt` (30 s cooldown, 3 resends per 15 min). If allowed it makes a 6-digit code, stores it in memory with the time, logs `[DEV] OTP for ...` and returns `resendAt`.
   - A rate-limited result is `{ ok: false, reason: 'rate_limited', kind: 'cooldown' | 'limit', retryAt, codeValid }`. `kind` is `'limit'` once the window already holds 1 + 3 sends; `codeValid` is true while an unexpired code exists for that target.
   - If rate limited and `codeValid`, the screen goes to the code screen with `resendAt = retryAt` (the earlier code still works).
   - Otherwise it shows "Too many tries. Try again at HH:MM."
6. **Verify screen.** `router.push({ pathname: '/verify', params: { kind, value, resendAt } })`. The screen shows 6 boxes and a countdown until Resend is allowed.
7. **signIn.** The user types the code and taps Verify. The screen calls `useSession().signIn(target, code)`.
8. **verifyOtp.** The context calls `auth.verifyOtp`. Results: `ok`, or `wrong_code`, `expired`, `no_code`. A correct code is used up.
9. **saveSession.** On success the context builds `{ target, signedInAt }`, bumps its change counter (race protection), calls `saveSession` (JSON into SecureStore or localStorage) and sets the in-memory session.
10. **Home.** The verify screen clears the navigation stack (`dismissAll`) and does `replace('/home')`, so Back cannot return to sign-in. Home shows "Signed in as ...". Log out calls `signOut`, clears storage and memory, clears the stack and replaces with `/sign-in`.

On the next launch step 1 finds the saved session, so step 2 goes straight to Home.

## Where to swap things later

- Real SMS/email: replace the internals of `src/services/auth.ts`; keep `sendOtp` and `verifyOtp` signatures.
- Different storage: replace `storage` in `src/services/session.ts`.
- Screens and rules should not need to change for either.
