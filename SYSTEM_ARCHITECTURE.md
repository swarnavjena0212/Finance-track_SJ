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

---

# Phase 2 addition: theme, motion and haptics (warm glass UI, 2026-12-10)

Nothing in layers 3 to 6 above changed (`src/auth/**` and `src/services/**` are untouched). The new work sits in the screens, the components, and a small new "look and feel" layer under them.

| Layer | Files | Job |
|---|---|---|
| 1. Screens | `app/*.tsx` | Same screens; now compose the glass components and play entrances |
| 2. Components | `src/components/*` | Existing five restyled; new: `GlowBackground`, `GlassCard`, `Rise`, `HeroCoin`, `SuccessTick`, `useSvgId` |
| 2a. Look and feel (new) | `src/theme/tokens.ts`, `src/theme/motion.ts`, `src/theme/contrast.ts`, `src/utils/haptics.ts` | Colours and fonts, animation constants and the reduced-motion hook, a contrast checker, vibration |

New and changed pieces:

| Piece | What it does |
|---|---|
| `GlowBackground` | Two static SVG radial glows behind a screen; `variant="mirrored"` swaps the corners. Hidden from screen readers |
| `GlassCard` | Translucent fill plus 1 px border, radius `card` or `pill` |
| `Rise` | Staggered entrance (fade in, lift 12 px) by `index`; plain children on web and under reduced motion |
| `HeroCoin` | SVG rupee coin, optional glass chips (Food, Bills, Travel), optional launch pulse; hidden from screen readers |
| `PrimaryButton` | Gradient pill with arrow, or glass variant with icon; press spring |
| `SegmentedTabs` | Glass track, sliding accent indicator, optional icons |
| `TextField` | Glass field, focus glow (animated border and halo); error border wins |
| `OtpInput` | Glass code boxes, digit pop, active halo, row shake when `shakeKey` changes |
| `SuccessTick` | Green check that pops in; takes `visible` |
| `motion.ts` | `motion` (stagger 60, rise 12, enter 360, quick 150, shake 300, successPause 300), `spring`, `useReduceMotion` |
| `haptics.ts` | `tap`, `success`, `error`; no-op on web; never throws |

Which screen uses what:

| Screen | Uses |
|---|---|
| `app/_layout.tsx` | loads Inter and Plus Jakarta Sans, dark `StatusBar`, background `contentStyle`, Stack animations (verify slides from the right; home and sign-in fade) |
| `app/index.tsx` (launch loader) | `GlowBackground`, `HeroCoin` with `pulse` (the one allowed loop) |
| `app/sign-in.tsx` | `GlowBackground`, `Rise` 0 to 5, `HeroCoin` with chips, `SegmentedTabs` (with icons), `TextField`, `PrimaryButton`, `GlassCard` (trust badge), `haptics.tap` |
| `app/verify.tsx` | `GlowBackground`, `Rise` 0 to 4, `GlassCard` (back circle, countdown pill), `OtpInput` with `shakeKey`, `SuccessTick`, `PrimaryButton`, `ErrorLine`, `haptics.success` / `haptics.error`, `motion.successPause` |
| `app/home.tsx` | `GlowBackground` (mirrored), `Rise` 0 to 3, `GlassCard` (profile, "Coming next"), gradient avatar, `PrimaryButton` (glass, icon) |

```mermaid
flowchart TD
  subgraph Screens["Screens (app/)"]
    IDX[index.tsx]
    SI[sign-in.tsx]
    VF[verify.tsx]
    HM[home.tsx]
  end
  subgraph Comp["Components (src/components)"]
    GLOW[GlowBackground]
    GLASS[GlassCard]
    RISE[Rise]
    COIN[HeroCoin]
    BTN[PrimaryButton]
    TABS[SegmentedTabs]
    FIELD[TextField]
    OTP[OtpInput]
    TICK[SuccessTick]
  end
  subgraph Look["Look and feel"]
    TOK[theme/tokens.ts]
    MOT[theme/motion.ts]
    HAP[utils/haptics.ts]
  end
  IDX --> GLOW
  IDX --> COIN
  SI --> GLOW
  SI --> RISE
  SI --> COIN
  SI --> TABS
  SI --> FIELD
  SI --> BTN
  SI --> GLASS
  SI --> HAP
  VF --> GLOW
  VF --> RISE
  VF --> GLASS
  VF --> OTP
  VF --> TICK
  VF --> BTN
  VF --> HAP
  VF --> MOT
  HM --> GLOW
  HM --> RISE
  HM --> GLASS
  HM --> BTN
  Comp --> TOK
  RISE --> MOT
  BTN --> MOT
  TABS --> MOT
  FIELD --> MOT
  OTP --> MOT
  TICK --> MOT
  COIN --> MOT
```

## What changed in the sign-in data flow

The steps above still hold. Additions, all in the screens:

- After `sendOtp` succeeds (or is rate-limited with a still-valid code), `sign-in.tsx` fires `haptics.tap()` just before `router.push` to `/verify`. A validation failure or a refused send fires no haptic.
- On the code screen, a correct code now does not navigate at once. `verify.tsx` keeps the in-flight flag set, shows `SuccessTick`, fires `haptics.success()`, and after `motion.successPause` (300 ms, a hard cap) runs `dismissAll` then `replace('/home')`. Taps during the pause are ignored, so there is no second submit.
- Any failed verify result (wrong, expired or no code) bumps `shakeKey`, which makes `OtpInput` shake and turns its borders red, and fires `haptics.error()`. (Open minor: the shake and error haptic also fire for reasons other than a wrong or expired code.)
- If the screen is already gone when a correct code returns, it navigates immediately with no tick, timer or haptic.
- Under the system "reduce motion" setting: entrances, the launch pulse, the digit pop and the shake are skipped; the tab indicator and focus glow snap; red borders, the tick and haptics still happen.

## Where to swap things later

- Colours or fonts: `src/theme/tokens.ts` (one file; legacy key names are still in use).
- Animation timing: `src/theme/motion.ts`.
- Haptics: `src/utils/haptics.ts` is the only file that imports `expo-haptics`.
