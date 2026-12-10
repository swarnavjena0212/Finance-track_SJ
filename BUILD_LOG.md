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

---

## 2026-12-10: Phase 2, warm glass UI

**Goal:** same three screens and the launch loader, same logic, a much richer look and feel: warm dark palette, glass cards, a drawn coin, motion and a few vibrations. Design and plan: `docs/superpowers/specs/2026-12-10-warm-glass-ui-design.md` and `docs/superpowers/plans/2026-12-10-warm-glass-ui.md`; mockup `docs/design/warm-glass-mockup.png`. Branch: `feat/auth-screens` (still unmerged).

**Background.** The owner liked the dark, warm-glow reference over the light pastel one (seen side by side) and chose Reanimated over the built-in `Animated` and Lottie (ADR-007, ADR-008). The owner also asked for "more premium and easily readable" type; the assistant chose Plus Jakarta Sans plus Inter. After a builder check the assistant recorded eight further calls in the design ("Decisions after the builder check"), marked for the owner: leave the owner's exercise alone, a 300 ms success tick before Home, Reanimated setup as a gate, reduced-motion rules, system chrome colours, the trust-badge wording, a hidden illustration, and a frozen set of strings and labels.

**How it was built.** Same subagent-driven method: per task a builder, then a reviewer, then fix rounds. The ledger is `.superpowers/sdd/2026-12-10-warm-glass-ui/progress.md`. Execution happened in place on the branch, with no worktree (ruling), because the owner's uncommitted exercise lives in this checkout. The disk (C:) ran out of space during the build (Jest and npm failed with ENOSPC), so test runs used a temp folder and Jest cache on D:.

**Rulings made during the build (R1 to R11, short).** Characterization tests may pass before a change, with at least one RED test per task (R1). The test gate is "everything passes except the one `isValidIndianMobile` stub case" (R2). Reanimated web bundling was carried to the first task that imports it (R3). Temp and cache on D: (R4). `expo-asset` installed as a missing peer, the one exception to "no other new dependencies" (R5). The plan-mandated `Rise` reduced-motion test must discriminate (R6). Single-quote style kept (R7). Paste and fast-typing "submits once" asserted at screen level (R8). `Rise` renders plain children on web (R9). No code change for the 320 dp hero width, because a browser measurement showed no overflow (R10). No auto-submit added to the code screen (R11).

### What was built, per task

| Task | Built | Commits |
|---|---|---|
| 1 | Warm palette remapped in `tokens.ts`; `motion.ts`, `contrast.ts`, `haptics.ts`; fonts (Inter, Plus Jakarta Sans); packages reanimated, worklets, svg, linear-gradient, haptics; Jest setup for Reanimated; `app.json` colours | d9862d4, fix 0876857 |
| 2 | `GlowBackground`, `GlassCard`, `Rise`, `HeroCoin`, `useSvgId` | c3f23d9, fixes 4cdd9cf, 1b0109b |
| 3 | `PrimaryButton` (gradient and glass), `SegmentedTabs` (sliding indicator), `TextField` (focus glow); `expo-asset` added | 26f670f, fixes 64dbcc9, 455a949 |
| 4 | `OtpInput` glass boxes, digit pop, shake by `shakeKey` | a017bf8 |
| 5 | Launch screen and sign-in screen restyle, Stack transitions, haptic on code sent | 11def7f, fixes 10d11aa, 62b8216, f40f054 |
| 6 | Code screen and home restyle, `SuccessTick`, 300 ms success pause, error haptic and shake | 694f2df, fixes 10c496c, 685812d, 591e16b |
| 7 | These docs | this commit |

### What the reviews found, and how it was fixed

- **Task 1.** (Important) Reanimated was proven only through a mock, and reduced-motion paths could not be reached in tests; fixed by documenting the override (mock our `useReduceMotion` wrapper) and asserting both labels. (Important) `jest.setup.js` leaned on private module paths without saying why; now commented with versions and the failed alternatives.
- **Task 2.** (Important) Fixed SVG gradient ids would clash when two instances share a web page; fixed with per-instance ids (`useSvgId`). (Important) `Rise` tests passed either way; made discriminating, then the entering config itself (delay, duration, offset) is asserted. The builder noted `expo-asset` was missing, so Ionicons failed under Jest; Task 3 installed it.
- **Task 3.** (Important) The tab indicator slid in from tab 0 on first measure; fixed to snap, then moved into a layout effect so it never paints at 0. (Important) The focus glow used `shadow*`, which Android ignores; added a halo view. Quote-style churn was reverted.
- **Task 4.** Approved as built. The controller's wording "onComplete" was off (the component exposes `onChange`).
- **Task 5.** (Important) Tests inside `app/` were picked up as routes; moved to `src/__tests__/screens/`. (Important, found by the controller in the browser) Reanimated web entrances stacked and hid the sign-in content; `Rise` now renders plain children on web. (Important) Hero chips covered the coin and the `₹`; chips are now positioned from the coin size, fixed at 112 x 28 with one-line labels, and the hero sizes its own footprint. A possible overflow at 320 dp was measured in the browser and did not occur (no code change).
- **Task 6.** (Important) The phone avatar showed "+"; now the first digit of the national number. (Important) A success arriving after the screen unmounted; handled by a `mounted` ref, then re-armed in the effect body so StrictMode remounts still show the tick. (Important) The pending-sign-in test leaked an open `act` and made later tests order-dependent; rewritten to call the handler directly and clean up in `finally`. Later tests no longer depend on order.

### Tests

Baseline before this phase: 49 tests, 48 pass, 1 fails (the owner's `isValidIndianMobile` stub). Totals as last stated in each task report (passes plus the 1 stub failure): Task 1 62, Task 2 70 (first report), Task 3 84, Task 4 93, Task 5 99 (first report; later rounds only said "1 failure, the stub"), Task 6 117.

At 591e16b, run again for this entry: **15 suites, 117 tests, 116 pass, 1 fails** (the `isValidIndianMobile` stub case, by design). Screen tests: 20 of 20 pass (split home 4, launch 2, sign-in 5, code screen 9, counted from the test files in my own run at 591e16b). `npx tsc --noEmit` clean at the last gate. `verify.test.tsx` passed 9 of 9 under four shuffled orders (seeds 1, 42, 777, 2026) in the controller's gate. Each task's implementer reported a successful web export (task reports 1–6); not re-run by the controller. Caveat: Reanimated is replaced by its mock under Jest, so tests show configuration, not how motion looks.

### Verified and not verified

Observed by the controller in the web preview (phone-sized viewport, Email tab, as recorded in the ledger):
- ✅ Sign-in screen layout at 360 x 640: chips around the coin, `₹` clear, trust badge and terms line visible, Email tab selected with the indicator sliding. At 320 x 568 nothing overflowed.
- ✅ Code screen layout; a wrong code gives red boxes and "That code doesn't match. Try again."
- ✅ A correct code shows the spinner and then lands on Home; the home layout matches the mockup.
- ✅ Reloading while signed in (observed later on 2026-12-10, after PR #1 was opened): reopening the preview went straight to Home, still "Signed in as test@example.com". This is the web path (the session in browser storage), not SecureStore on a phone.
- ✅ Log out (same check): tapping Log out on Home went back to the sign-in screen, and signing in again with the Email tab reached the code screen.

Not verified, and why:
- ⚠️ Anything on a real Android phone or in Expo Go: look, fonts, layout with the keyboard open (360 x 640), the `₹` glyph in Plus Jakarta Sans 800 in SVG text, the tab indicator's first frame.
- ⚠️ Animation smoothness and the animations themselves: entrances run nowhere we have looked (web skips them), and no observation records the digit pop, the shake motion, the success tick pop, the launch pulse or the focus glow.
- ⚠️ Haptics: web has none; the tests use a mock.
- ⚠️ The phone-number path end to end: blocked while the owner's `isValidIndianMobile` exercise is a stub.
- ⚠️ The launch screen in the browser: the ledger records no observation.
- ⚠️ The Phase 1 phone-only items (hardware Back, SMS autofill, paste, reopen stays signed in) are still not verified.

### Review items left open on purpose (deferred Minors; not fixed)

- Theme and haptics: the `haptics` "swallows rejections" test cannot fail; its `Platform.OS` override is restored only in `afterAll`; the `jest.setup.js` override example uses a relative path that only works inside test files; the `motion.test` reduced-motion mock is not reset in `afterEach`.
- Primitives: pulse tests do not check the animation is cancelled and there is no pulse-on test; `primitives.test` mock return values are not reset between tests; the mirrored `GlowBackground` test is identical to the default; the id test covers only radial gradients (no check that each `url(#id)` matches an `id`); the `Node` type in `primitives.test` shadows the DOM one; the `withInitialValues` and duration assertions were not mutation-checked and constants are not pinned to literals; `HeroCoin` has no `pointerEvents="none"`; `chipOffsets` and `HeroCoin` doc comments are slightly inaccurate (the Bills chip overlaps the coin face, the wrapper width grows); offsets are paired with chips by array index; the footprint test does not assert every chip lies inside the width; the geometry test uses brittle `.parent` access; `GlowBackground` JSX formatting.
- Controls: the tab indicator is about 1 px too wide (border not subtracted); the reduced-motion tests for the controls are vacuous and there is no "error beats focus" test; `pointerEvents` is passed as a prop in several components (deprecated, a web warning); `TextField` import formatting; the halo fill `rgba(249,115,22,0.12)` duplicates the accent colour as a literal (also in `OtpInput`); a resize between two non-zero widths springs instead of snapping; the before-paint snap cannot be told apart from a plain effect in tests, and `useLayoutEffect` on web static render was not separately checked.
- Code boxes: the pop animation is untested (per box, backspace, reduce); the "keeps red borders" test does not check the colour; the fast-typing assertion is weak and one rerender test is near-vacuous; the active scale snaps and the halo does not scale; radius 17 and the halo literal are not tokens.
- Sign-in and screens: no test that a haptic is skipped on validation failure or a rate-limit refusal; the haptic on the rate-limited-but-valid path is uncommented; the code screen's shake and error haptic fire for every failure reason, not only wrong or expired; the reduced-motion test mock does not reach the verify timer; a double press while `signIn` is pending is untested (guarded in code by `busy`); the pending test walks the instance tree and calls `release()` outside `act`; the success path unmounts twice; the comment at `verify.tsx` line 133 says `busy` stays true but the `finally` block does reset it on that branch; the pending test's direct `onClick` can print three "not wrapped in act" warnings in shuffled runs (`verify.test.tsx`, around line 170), and the tests still pass.
- Design vs code: the motion table's field cross-fade on the tab switch is not implemented.
- Phase 1 gaps remain as listed in the 2026-12-09 entry (wrong-code guesses unlimited, loose email check, and so on).

### Owner exercise

Still open: `isValidIndianMobile` in `src/auth/validation.ts` is a `TODO(human)` stub, uncommitted and untouched by this phase. When it is done all 117 tests should pass, and phone sign-in can be checked in the preview.
