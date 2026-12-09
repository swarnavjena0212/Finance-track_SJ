# Build Log

## 2026-12-09: Phase 1, sign-in screens

**Goal:** sign in with phone or email + 6-digit OTP, keep the session, placeholder home. Design and plan: `docs/superpowers/specs/2026-12-09-auth-screens-design.md` and `docs/superpowers/plans/2026-12-09-auth-screens.md`.

**Background.** The owner first had a Python/Streamlit prototype (receipt upload). They chose to start this repo fresh for the PRD; the old history is kept in a bundle file outside the repo.

**How it was built.** Subagent-driven: for each task one builder agent wrote code (test first where it makes sense) and one reviewer agent checked it against the spec. Fixes were made in "fix rounds". Branch: `feat/auth-screens`.

**Decisions made with the owner before building.** Sign-in method (chose phone OR email, both with 6-digit OTP); dark theme; Mobbin was tried for UI references and skipped (paywall); UI/UX Pro Max used for colours and fonts (Caveat rejected, IBM Plex Sans chosen, dark button text for contrast 4.7:1 vs 3.8:1); build mode: the user was offered "build here inline" (recommended for learning) versus "subagent-driven" (a fresh builder + reviewer per task) and chose subagent-driven. Details in `ARCHITECTURE_DECISIONS.md`.

### What was built, per task

| Task | Built | Commits |
|---|---|---|
| 1 | Expo scaffold (SDK 58, RN 0.88), Expo Router, theme tokens, Jest | 7b00c9a, fix e5a8983 |
| 2 | Phone/email normalize and validation (`validation.ts`) | 1ba21f0, fix 8dd187d |
| 3 | OTP rules and fake auth service (`otpRules.ts`, `auth.ts`) | acd77e1 |
| 4 | Session storage and `SessionProvider` / `useSession` | dd3fe55, fix 0ad6cac |
| (extra) | Web preview: react-native-web, launch config | de6ac3e |
| 5 | Screens (sign-in, verify, home) and components | a0bcd84, fix 62a87b3 |
| 6 | These docs | this commit |

### What the reviews found, and how it was fixed

- **Invented colours (Task 1).** The builder made up palette values because the task text pointed at "values above" that it was never given. Fixed to the spec palette; process fix: every later task carried the full constraints block. Also an off-palette icon background in `app.json`.
- **Jest types missing (Task 2).** `npx tsc --noEmit` failed because `tsconfig.json` did not know Jest's globals (`describe`, `it`). Fixed with `"types": ["jest"]`.
- **Session load problems (Task 4).** (1) If loading the session failed, the app stayed on the spinner forever. (2) Stored JSON of the wrong shape was accepted as a session. (3) Race: the start-up load could finish after a sign-in or sign-out and overwrite it. Fixed with a catch, a shape check (`isSession`), and a change counter. Also `signOut` now clears memory even if storage fails.
- **Web preview dead end.** SecureStore does not exist on web, so a correct code ended with "Couldn't save your sign-in". Added a web-only localStorage fallback.
- **Android Back after sign-in (Task 5).** Back from Home returned to the sign-in screen. Fixed by clearing the stack on sign-in and sign-out, and redirecting signed-in users away from sign-in.
- **Cooldown shown as "Too many tries" (Task 5).** The 30 s resend cooldown was treated as the 3-per-15-min limit. Now a cooldown-only wait goes to the code screen with the countdown; the real limit shows the "Try again at HH:MM" message.
- **Paste into a full code field** kept the old digits; now a full pasted code replaces them. Non-code errors no longer turn the code boxes red.

### Final review fix wave

- Rate-limited `sendOtp` result now carries `kind: 'cooldown' | 'limit'` and `codeValid`; sign-in goes to the code screen when `codeValid`, otherwise shows "Try again at HH:MM". The time-based guess was removed.
- In-flight guards (`useRef`) on Get OTP, Verify and Resend; Verify and Resend cannot overlap.
- OtpInput has no `maxLength`, so `482 913` / `482-913` pasted into full boxes gives `482913`.
- `createAuthService` throws in a release build (`__DEV__` false).
- Save-failure copy is now "Couldn't save your sign-in. Resend a new code." (the code is already used up).
- `/verify` validates its params (`isValidIndianMobile` / `isValidEmail`) and redirects to `/sign-in` otherwise.
- `.claude/settings.local.json` is git-ignored.
- Tests: 49 (added cooldown/limit kind, expired `codeValid`, release guard). On-device checks are still not verified (see below).

### Tests

Final: **5 suites, 49 tests** (validation, OTP rules, auth service, session storage on web, session context). Run `npm test` and `npx tsc --noEmit`. The OtpInput component and the screens have no automated tests; they were checked by reading and by the web preview.

### Known gaps left on purpose (from reviews)

- Wrong-code guesses are not limited (only sends are).
- A few missing edge-case tests (empty string, 12 digits not starting 91, per-target limit isolation, exact 15-minute boundary).
- Email check is loose (`a@b..c` passes).
- No catch around `sendOtp` (a real backend can throw).
- The verify screen has no signed-in guard (web Back button).
- `accessibilityLiveRegion` only works on Android.

### Still unverified (needs a real Android phone)

- ⚠️ Hardware Back button behaviour after sign-in and log out
- ⚠️ SMS code autofill
- ⚠️ Pasting a code on Android
- ⚠️ Close and reopen the app: still signed in (SecureStore on device)
- ⚠️ Error messages and layout with the keyboard open

### Owner exercise

Re-implement `isValidIndianMobile`; the existing tests are the checker. See `CONCEPT_CHECKPOINTS.md`.

### Loose end

A leftover scaffold folder `D:/scaffold-tmp` from Task 1 was not deleted automatically; the owner should decide.
