# Architecture Decisions (ADRs), Phase 1

An ADR records one decision: why, what else existed, and what it costs. All dated 2026-12-09.

Honesty rule: an alternative is called **considered** only if it was actually discussed. Others are listed as **exists, not evaluated**, meaning we know it exists but did not weigh it.

---

## ADR-001: Expo + Expo Router for the app and navigation

**Context.** We need an Android app built by a beginner, testable on a real phone quickly, with several screens (sign-in, code, home) and later more.

**Decision.** Use Expo (SDK 58) with TypeScript and Expo Router. Each file in `app/` is a screen; the file name is its address (`app/verify.tsx` is `/verify`). A root `app/_layout.tsx` defines one stack of screens.

**Alternatives.**
- Plain React Native CLI, React Navigation wired by hand, Flutter, native Kotlin: exist, not evaluated.
- Expo Router was the stack stated in the approved design; no competing navigation library was compared.

**Consequences.**
- Good: no native build tools needed, Expo Go runs it on a phone, screens are easy to find.
- Good: the same files also run in a browser (ADR-006).
- Cost: we depend on Expo's release cycle and conventions. Navigation behaviour (the stack, Back button) has to be understood: a review found the Back button returned a signed-in user to the sign-in screen until we cleared the stack.

**Status.** ✅ implemented and tested (logic). ⚠️ Android Back-button behaviour not yet verified on a phone.

---

## ADR-002: OTP (one-time code) instead of a password, phone or email

**Context.** The PRD wants users in quickly (FR-1.1). We discussed what to sign in with. Options: (A) phone + OTP, (B) email + password, (C) both.

**Decision.** Passwordless: the user enters a mobile number **or** an email, and a 6-digit code proves they own it. One code screen serves both. Rules: code valid 5 minutes, resend after 30 seconds, at most 3 resends per 15 minutes (FR-1.4).

**Alternatives.**
- Phone + OTP only: considered. Matches the PRD, extended by also allowing email.
- Email + password: considered, rejected. Needs signup, login and forgot-password screens and password storage; against the PRD.
- OTP plus a password backup: considered, rejected. About double the work.
- After phone OTP was chosen, the user asked to add email. A second choice was discussed: email with a 6-digit code (chosen: reuses the code screen, no passwords) versus email + password (rejected: extra screens and password rules).
- Google sign-in (FR-1.2) and a PIN/fingerprint lock (FR-1.3): planned for later, not evaluated against this choice.

**Consequences.**
- Good: nothing to remember, nothing secret to store or leak, one flow for new and returning users.
- Cost: needs a delivery channel (SMS costs money; email is nearly free); a user without signal cannot sign in; codes can be guessed unless attempts are limited.
- Known gap: wrong-code guesses are not limited yet (only sends are). Found in review as a minor note and left out of the spec. This is a **retrospective** note, not something we decided up front.

**Status.** ✅ implemented and tested. SMS autofill and paste on Android: ⚠️ not yet verified on a phone.

---

## ADR-003: Fake auth behind one module (the seam)

**Context.** Real SMS/email costs money and needs accounts, and Phase 1 is about the screens. But screens must not be rewritten later.

**Decision.** All auth lives in `src/services/auth.ts` with two functions: `sendOtp(target)` and `verifyOtp(target, code)`. For now it makes a random code, remembers it in memory and prints `[DEV] OTP for ...` to the terminal. Screens never talk to an auth provider directly (an anti-goal in the design). The service is built by `createAuthService({ now, random, log, delayMs })` so tests can inject a fake clock and fake randomness.

**Alternatives.**
- Supabase or Firebase were named as the likely real replacement; neither was compared. Exists, not evaluated.
- Skipping the fake and building a real backend now: not discussed.

**Consequences.**
- Good: swapping in a real backend later touches one file; rules are fully testable.
- Cost: the fake is not secure (code printed in the terminal, state lost on restart, no per-device protection). It must never ship as real auth.

**Status.** ✅ implemented and tested. Real backend 🗓️ planned.

---

## ADR-004: SecureStore for the session, with an unencrypted web fallback

**Context.** FR-1.5: stay signed in after the app restarts. The session (who you are, when you signed in) must be saved on the device.

**Decision.** On the phone, use `expo-secure-store`, which keeps data in the system's encrypted keystore. `expo-secure-store` has no web version, so for the browser preview only, `src/services/session.ts` falls back to `localStorage` when `Platform.OS === 'web'`. Stored JSON is checked on load (`isSession`); bad data counts as signed out.

**Alternatives.**
- AsyncStorage (unencrypted key-value storage): exists, not evaluated.
- Keeping the session only in memory: not an option given FR-1.5.
- Web fallback: it was added after the web preview was requested, because without it the flow dead-ended with "Couldn't save your sign-in". This was a ruling by the build controller, not a design-time choice.

**Consequences.**
- Good: phone sessions are encrypted at rest.
- Cost: on web the session sits in plain text in the browser. Acceptable only because the web preview is a developer tool and the session holds no secret (just a phone/email and a timestamp). It must not be used for real tokens.

**Status.** ✅ implemented and tested (web path under test; native path only through a mocked expo-secure-store; real device storage is not exercised in tests). ⚠️ SecureStore on a real phone and "reopen the app, still signed in" not yet verified.

---

## ADR-005: Dark theme, IBM Plex Sans, palette from UI/UX Pro Max

**Context.** A finance app should look calm and trustworthy. We needed colours and a font that are readable.

**Decision.** Dark theme only. Palette from the UI/UX Pro Max "personal finance tracker" suggestion: background `#0F172A`, card `#192134`, primary blue `#1E40AF`, CTA green `#059669`, muted `#94A3B8`, error `#F87171`. Text on the green button is dark (`#0F172A`): contrast 4.7:1, whereas white would be 3.8:1 and fail the 4.5:1 rule. Font: IBM Plex Sans. All values live in `src/theme/tokens.ts`.

**Alternatives.**
- Caveat (a handwriting font, the tool's first font pick): considered, rejected as unfit for a finance app.
- Mobbin screenshots for reference: tried, blocked by a paywall, skipped.
- Light mode: a non-goal for now.
- Other fonts and palettes: exist, not evaluated.

**Consequences.**
- Good: one file controls the look; contrast is checked.
- Cost: no light mode; the colours came from a tool, not from user testing.

**Status.** ✅ implemented. A review caught that colours had first been invented instead of taken from the spec; fixed. ⚠️ Look and feel not yet checked on a real phone screen.

*Update 2026-12-10: the colours and the IBM Plex Sans font of this ADR are superseded by ADR-008. The dark theme, tokens in one file and the 4.5:1 contrast rule stand.*

---

## ADR-006: react-native-web for a browser preview

**Context.** The owner wanted a quick phone-sized preview in the browser pane while building.

**Decision.** Add `react-native-web` and `@expo/metro-runtime`, plus a launch config. Run with `npx expo start --web`. Android in Expo Go stays the real target.

**Alternatives.** Expo Go on the user's Android phone remains the primary test target. The browser preview was added at the user's request, to watch the build side by side. Other preview options (emulators etc.): exist, not evaluated.

**Consequences.**
- Good: fast visual feedback without a phone.
- Cost: two extra dependencies; web differs from Android (no SecureStore, no hardware Back, no SMS autofill), so the preview can hide or invent bugs. It led directly to ADR-004's fallback.

**Status.** ✅ implemented; controller saw the sign-in and verify screens render in the preview and navigation and countdown work. Not a substitute for phone testing.

---

# Phase 2 (warm glass UI), dated 2026-12-10

Same rules as above: an alternative is **considered** only if it was actually discussed (here: in the approved design, `docs/superpowers/specs/2026-12-10-warm-glass-ui-design.md`); otherwise **exists, not evaluated**.

---

## ADR-007: Reanimated over the built-in Animated and Lottie

**Context.** The sign-in screens worked but felt flat. The owner wanted a rich feel and a smooth flow: entrances, a sliding tab indicator, springy presses, a shake on a wrong code. Animations must never block typing or navigation.

**Decision.** Use `react-native-reanimated` 4.7.1 with its required companion `react-native-worklets` 0.13.0, installed with `npx expo install`. Animation constants and the reduced-motion hook live in one place, `src/theme/motion.ts`; components import `useReduceMotion` from there, never from Reanimated directly. If Reanimated could not work in Expo Go and web on this SDK, the plan was to stop and ask the owner, not to fall back silently.

**Alternatives.**
- React Native's built-in `Animated`: considered. No extra setup, but its animations are driven step by step from the JavaScript thread and can stutter while the app is busy (the design's reasoning; not measured by us). Not chosen.
- Lottie animation files: considered, dropped. Needs designer-made files we do not have.
- Reanimated: chosen by the owner after the three were laid out.
- Other animation libraries: exist, not evaluated.

**Consequences.**
- Good: per-frame work runs on the UI thread; ready-made entering animations and springs.
- Cost: one more native-facing package (`react-native-worklets`) and a new concept to learn.
- Cost: Jest cannot run the real library. `jest.setup.js` swaps in Reanimated's mock and stubs two private module paths, so an upgrade of either package may break the test setup. Tests therefore prove configuration (delays, durations, targets, reduced-motion branches), not how the motion looks.
- Cost: on web, Reanimated's entering animations left wrappers absolutely positioned and hidden, which stacked the sign-in screen. Ruling R9: `Rise` renders plain children on web, so the web preview has no entrance stagger.
- Cost: Android ignores `shadow*`, so glows are also drawn as halo views.

**Status.** ✅ implemented and tested (with the Reanimated mock). ✅ Web preview checked by the controller on phone-sized screens. ⚠️ Not verified: any animation on a real Android phone or in Expo Go, smoothness, and the entrance animations (never seen running, because web skips them). Smoothness is the design's reason for choosing Reanimated, and it is still unproven on a device.

---

## ADR-008: Warm dark palette, glass without real blur, trust-badge wording

**Context.** The owner gave two reference designs: a dark food-ordering app with a warm orange glow and a light pastel grocery app. ADR-005's blue-and-green dark theme was functional but flat.

**Decision.** A warm dark palette in the same token file (`src/theme/tokens.ts`): background `#120D0A`, accent `#F97316` with `#F59E0B` as the gradient end, `#FB923C` for accent text, `#1C0D02` for text on orange, muted `#B8A89A`, error `#F87171`, success `#34D399`, and translucent "glass" fills (`rgba(255,255,255,0.06)` and `0.10`) with a `rgba(255,255,255,0.14)` border. Radii: text field and glass card 20 (`radius.card`), pill 999; the individual code boxes use 14 (a literal in `OtpInput.tsx`, not a token). Fonts: Plus Jakarta Sans 700/800 for headlines, button labels and the brand name; Inter for everything else; digits use tabular figures. The old token names were kept and given the new values.

Recorded calls inside this decision (made by the assistant, marked for the owner in the design):
- **Glass without real blur.** Glass is a translucent fill plus a 1 px light border. Reason given: the only thing behind the cards is the smooth glow, so a blur would look almost the same, and blur on Android in Expo Go is unreliable and costly.
- **Trust badge wording.** The sign-in badge reads "No password needed — sign in with a one-time code". The wording "your data stays on your phone" was rejected in the design because it would stop being true once a real backend exists.

**Alternatives.**
- Light and fresh (the pastel grocery direction): considered. Dark-warm and light-fresh were shown side by side; the owner chose dark-warm.
- Real blur (for example `expo-blur`): exists, not evaluated beyond the reason above.
- Other palettes and font pairings: exist, not evaluated. The font pairing was the assistant's call after the owner asked for "more premium and easily readable"; the updated mockup (`docs/design/warm-glass-mockup.png`) states it in its caption (headlines Plus Jakarta Sans, text and numbers Inter).

**Consequences.**
- Good: one file still controls the look; contrast was computed (all text pairs at least 4.5:1; see the handbook note) and is asserted by `src/theme/__tests__/contrast.test.ts` for the main pairs.
- Cost: still dark only, no light mode or switcher.
- Cost: remapping in place left duplicate and misnamed tokens (`primary`, `cta` and `accent` are the same orange; `cta` and `onCta` names are legacy).
- Cost: the palette is a design choice, not user-tested.

**Supersedes.** ADR-005's colours. ADR-005's choice of IBM Plex Sans is also replaced by the fonts above (IBM Plex Sans is removed); the owner asked for the change on 2026-12-10. The rest of ADR-005 stands: dark theme, tokens in one file, the 4.5:1 contrast rule.

**Status.** ✅ implemented. ✅ Looked at in the web preview by the controller (sign-in, code screen, home). ⚠️ Look and feel not checked on a real phone screen; ⚠️ the `₹` glyph in Plus Jakarta Sans 800 inside SVG text is not checked on Android.
