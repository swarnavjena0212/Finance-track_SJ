# Learning Handbook (Phase 1: sign-in)

How to read this: one entry per concept, 15 numbered points each. Plain English first, jargon explained when it first appears.

Status marks: ✅ implemented (and tested) / 📘 studied / 🗓️ planned. Anything that works in tests but has not been tried on a phone says so (tests mock the phone's storage, they do not touch a real device).

Alternatives: "considered" means we really discussed it. "Exists, not evaluated" means it is a real option we did not weigh.

Concepts:
1. Expo and Expo Router
2. Passwordless OTP authentication
3. SecureStore (and the web fallback)
4. React Context (SessionProvider / useSession)
5. Dependency injection for testing
6. Race conditions (the session load race)

Then: "Phase 1: what we are doing / what we are not doing".

Added 2026-12-10 (Phase 2, warm glass UI), at the end of this file: 7. Reanimated (animation on the UI thread), 8. SVG drawing in React Native, a note on design tokens remapped in place, and "Phase 2: what we are doing / what we are not doing".

---

# 1. Expo and Expo Router

1. **What it is.** React Native lets you build phone apps with React and TypeScript. Expo is a toolkit around it that handles setup, running and building. Expo Router is Expo's navigation: every file inside `app/` is a screen, and the file name is its address.
2. **Why it exists.** Phone apps need many screens and a way to move between them. Setting that up by hand is fiddly. File-based routing means "add a file, get a screen".
3. **How it works internally.** Expo Router reads the `app/` folder at start-up and builds a table of routes (`/sign-in`, `/verify`, `/home`). `_layout.tsx` wraps its sibling screens; ours uses a **Stack**, a pile of screens where `push` adds one on top and Back removes the top. `replace` swaps the top screen. `dismissAll` empties the pile down to the first screen.
4. **Where in this project.** `app/_layout.tsx` (root, fonts, provider, stack), `app/index.tsx` (redirect), `app/sign-in.tsx`, `app/verify.tsx`, `app/home.tsx`. Config: `app.json`, `package.json` (`"main": "expo-router/entry"`).
5. **Code walkthrough.** From `app/index.tsx`:
   ```tsx
   if (isLoading) { /* spinner */ }
   return <Redirect href={session ? '/home' : '/sign-in'} />;
   ```
   The first screen never shows content; it just routes by whether a session exists. From `app/sign-in.tsx`, passing data to the next screen:
   ```tsx
   router.push({ pathname: '/verify', params: { kind, value, resendAt: String(resendAt) } });
   ```
6. **Data flow.** App starts, `index` waits for the session load, redirects. Sign-in pushes `/verify` with the target in the route params; verify reads them with `useLocalSearchParams`. After success: `dismissAll()` then `replace('/home')`.
7. **Real-world use.** Most new Expo apps use Expo Router. Websites use the same idea (Next.js folders are pages).
8. **Alternatives.** Plain React Native CLI, React Navigation configured manually, Flutter, native Android: exist, not evaluated. Nothing was compared against Expo Router in this phase.
9. **Trade-offs.** Easy to start and no native tooling, but you follow Expo's conventions and release schedule. The stack has to be managed or Back misbehaves (see 10).
10. **Common mistakes (real ones here).** (a) After signing in, Android Back took the user back to the sign-in screen, because sign-in stayed on the stack. Fix: clear the stack with `dismissAll` and `replace`, and make the sign-in screen redirect if a session exists. (b) Passing data in params turns numbers into strings (`resendAt: String(...)`, read back with `Number(...)`). (c) Reading params on a screen opened directly with none: we redirect to `/sign-in` when kind or value is missing.
11. **How to test it.** Logic is not unit-tested for screens. Run `npx expo start --web`, sign in, and click through; on a phone, press the hardware Back button after sign-in and after Log out. `npx tsc --noEmit` catches wrong route strings only partly.
12. **Security notes.** Navigation is not security: hiding a screen does not protect data. Screens check the session themselves (Home redirects when there is none).
13. **Interview question.** "Why did Back return to the login screen after signing in, and how did you fix it?" **Model answer:** Sign-in was still in the navigation stack under Home. I cleared the stack with `dismissAll` and used `replace` for Home, and added a guard so a signed-in user who reaches sign-in is redirected to Home. Both together, because a guard alone races the navigation.
14. **Status.** ✅ implemented. ⚠️ Not yet verified on a phone (hardware Back button).
15. **Further reading.** https://docs.expo.dev/router/introduction/ · https://docs.expo.dev/router/basics/navigation/ · https://docs.expo.dev/get-started/introduction/

---

# 2. Passwordless OTP authentication

1. **What it is.** Signing in without a password. You give a phone number or email, the app sends a 6-digit code to it, and typing the code proves you own that number or email. OTP = One-Time Password.
2. **Why it exists.** Passwords get forgotten, reused and leaked. A code proves control of a channel right now. In India, phone + OTP is what most people already expect.
3. **How it works internally.** (1) Clean and validate the input. (2) The server makes a random code, remembers it with the time, and delivers it. (3) The user types it. (4) The server compares, checks the age, and marks it used. Safety rules wrap this: expiry (5 min), cooldown between sends (30 s), a cap of 3 resends per 15 min. Our "server" is fake and lives in memory.
4. **Where in this project.** `src/auth/validation.ts` (clean/check input), `src/auth/otpRules.ts` (the numbers and rules), `src/services/auth.ts` (fake send/verify), `app/sign-in.tsx`, `app/verify.tsx`, `src/components/OtpInput.tsx`.
5. **Code walkthrough.** The rules in `otpRules.ts`:
   ```ts
   export const CODE_TTL_MS = 300_000;
   export const RESEND_COOLDOWN_MS = 30_000;
   export const MAX_RESENDS = 3;
   export const RESEND_WINDOW_MS = 900_000;
   ```
   and the fake send in `auth.ts`:
   ```ts
   log(`[DEV] OTP for ${formatTarget(target)}: ${code}`);
   ```
6. **Data flow.** Type -> `normalizePhone` -> `isValidIndianMobile` -> `sendOtp` (checks `nextResendAt`) -> code stored in memory + printed in the terminal -> verify screen -> `signIn` -> `verifyOtp` (no_code / expired / wrong_code / ok) -> session saved. Full steps in `SYSTEM_ARCHITECTURE.md`.
7. **Real-world use.** UPI apps, banks, delivery apps. Real systems send via an SMS provider or email service, and often use trusted-device checks too.
8. **Alternatives.** Considered in the design: phone + OTP only (extended to email too); email + password (rejected: more screens, passwords to store); OTP plus password backup (rejected: double the work). Google sign-in and a PIN/fingerprint lock are planned for later; they were not weighed against OTP. Magic links, passkeys, authenticator apps: exist, not evaluated.
9. **Trade-offs.** Nothing to remember or leak, one flow for everyone; but you need a delivery channel (SMS costs money), no signal means no sign-in, and short codes can be guessed unless attempts are limited.
10. **Common mistakes (real ones here).** The 30-second cooldown was shown as "Too many tries", confusing a short wait with the real limit; fixed so the user goes to the code screen with the countdown. The service now says which case it is (`kind: 'cooldown' | 'limit'`) and whether the old code is still valid (`codeValid`), so the screen no longer guesses from the time. `createAuthService` also throws in a release build (`__DEV__` false), because the fake service prints codes. Another: `normalizePhone` drops letters, so `98765a3210` becomes 9 digits; so always validate **after** normalizing. Also a known gap: wrong-code guesses are not limited yet (retrospective note from review).
11. **How to test it.** `npm test`: `validation.test.ts`, `otpRules.test.ts`, and `auth.test.ts` (send, verify, wrong code, expiry, rate limits) with a fake clock. By hand: run the app, read the `[DEV] OTP` line in the terminal.
12. **Security notes.** The fake prints the code in the terminal: for development only, never ship. Real version needs: limit on wrong guesses, codes stored hashed, server-side limits per phone and per device, no revealing whether an account exists. Paste is allowed on purpose (WCAG 2.2 accessible authentication).
13. **Interview question.** "Why is a 6-digit OTP safe enough, and what makes it unsafe?" **Model answer:** It is safe because it is short-lived, single-use and rate-limited. With one million combinations, an attacker with unlimited guesses in the 5-minute window could succeed, so the real system must also cap wrong attempts. Our prototype caps sends but not guesses yet.
14. **Status.** ✅ implemented and tested (fake delivery). 🗓️ Real SMS/email planned. ⚠️ SMS autofill and Android paste not yet verified on a phone.
15. **Further reading.** https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html · https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html · https://docs.expo.dev/versions/latest/sdk/securestore/ (for what happens after sign-in)

---

# 3. SecureStore (and the web fallback)

1. **What it is.** `expo-secure-store` saves small pieces of text on the phone using the system's protected storage (Android Keystore, iOS Keychain). We save the session (who is signed in, and when) so it survives closing the app.
2. **Why it exists.** Memory is wiped when the app closes. Plain files are readable by anything that can read them. Protected storage is built for secrets.
3. **How it works internally.** The operating system holds an encryption key the app cannot export. SecureStore asks it to encrypt before writing and decrypt on read. Our code turns the session into JSON text, stores it under the key `upi_tracker_session`, and on load parses it and **checks its shape**.
4. **Where in this project.** `src/services/session.ts` (save/load/clear and the `storage` wrapper), used by `src/auth/SessionContext.tsx`. Tests: `src/services/__tests__/session.web.test.ts` and `src/auth/__tests__/SessionContext.test.tsx`.
5. **Code walkthrough.**
   ```ts
   const storage = {
     async get(key) {
       if (Platform.OS === 'web') return globalThis.localStorage.getItem(key);
       return SecureStore.getItemAsync(key);
     },
     ...
   ```
   and the shape check on load:
   ```ts
   const data: unknown = JSON.parse(raw);
   return isSession(data) ? data : null;
   ```
6. **Data flow.** Sign-in success -> `saveSession` -> storage. App start -> `loadSession` -> parse -> `isSession` ok? -> session in context. Bad or missing data -> treated as signed out. Log out -> `clearSession`.
7. **Real-world use.** Banking and wallet apps keep tokens in Keychain/Keystore-backed storage.
8. **Alternatives.** AsyncStorage (plain, unencrypted key-value) and in-memory only: exist, not evaluated (memory-only conflicts with FR-1.5). The web fallback to `localStorage` was a ruling during the build, not a discussed menu of options.
9. **Trade-offs.** Encrypted on the phone, tiny API; but small size limits, and no web support, so we needed a fallback.
10. **Common mistakes (real ones here).** (a) Trusting stored JSON: valid JSON of the wrong shape used to load as a session; now `isSession` rejects it. (b) If loading threw, the app sat on the spinner forever; now the error counts as "signed out". (c) Using SecureStore on web, which made a correct code end in "Couldn't save your sign-in".
11. **How to test it.** Unit tests run the web path (round trip, nothing stored, corrupt JSON, clear). The phone path needs a device: sign in, fully close the app, reopen, expect Home.
12. **Security notes.** The web fallback is **unencrypted**: anyone with the browser profile can read it. That is acceptable only because it is a developer preview and the session holds a phone/email and a timestamp, no password or token. When real tokens exist, do not put them in `localStorage`. Encryption on the phone is claimed from how SecureStore works, not yet checked on a device.
13. **Interview question.** "Why two storage implementations?" **Model answer:** SecureStore gives encrypted storage on the phone but does not exist on web, and I wanted a browser preview. I isolated storage behind three functions and used `localStorage` on web only, documented as unencrypted and dev-only, so the real target keeps its protection.
14. **Status.** ✅ implemented and tested (web path directly; the native SecureStore path only through a mocked expo-secure-store in the context tests, so real device storage is not exercised in tests). ⚠️ Not yet verified on a phone: SecureStore itself and "reopen the app, still signed in".
15. **Further reading.** https://docs.expo.dev/versions/latest/sdk/securestore/ · https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage

---

# 4. React Context (SessionProvider / useSession)

1. **What it is.** Context is React's way to share a value with every component below a certain point, without passing it through each one as props. `SessionProvider` holds the session; `useSession()` reads it.
2. **Why it exists.** Many screens need "who is signed in" (index, sign-in, home). Passing it by hand through every layer is tedious and error-prone.
3. **How it works internally.** `createContext` makes a channel. A Provider component puts a value into it. Any child calling `useContext` gets the latest value and re-renders when it changes. Our provider keeps `session` and `isLoading` in `useState`, loads the stored session once in `useEffect`, and exposes `signIn` and `signOut`.
4. **Where in this project.** `src/auth/SessionContext.tsx`; mounted in `app/_layout.tsx`; used in `app/index.tsx`, `sign-in.tsx`, `verify.tsx`, `home.tsx`. Tests: `src/auth/__tests__/SessionContext.test.tsx`.
5. **Code walkthrough.**
   ```tsx
   export function useSession(): SessionValue {
     const ctx = useContext(SessionContext);
     if (!ctx) throw new Error('useSession must be used inside SessionProvider');
     return ctx;
   }
   ```
   A clear error beats a confusing "cannot read property of null".
6. **Data flow.** Provider mounts -> `loadSession` -> `isLoading` false + session set -> screens re-render. `signIn` -> `verifyOtp` -> `saveSession` -> `setSession` -> every screen using the context updates (Home appears).
7. **Real-world use.** Auth state, theme, language and current-user data are the classic Context uses.
8. **Alternatives.** Redux, Zustand, passing props, other state libraries: exist, not evaluated.
9. **Trade-offs.** Built into React, no extra library; but every consumer re-renders when the value changes, and it is not meant for fast-changing data. We stabilise the value with `useMemo` and `useCallback`.
10. **Common mistakes.** `isLoading` stuck true when loading failed (fixed with `.catch`); forgetting the provider (we throw); `signOut` leaving the user "signed in" in memory when storage failed (fixed with `finally`); an unstable `value` object causing needless re-renders.
11. **How to test it.** `SessionContext.test.tsx` renders the provider with `@testing-library/react-native`: loading then restore, failed sign-in does not save, successful sign-in saves, sign-out clears, failing storage, the races, and use outside a provider.
12. **Security notes.** Context is memory in the app, not a security boundary. The session here is a convenience record; real authorisation must be enforced by a backend.
13. **Interview question.** "Why Context for the session instead of a state library?" **Model answer:** The shared state is tiny and changes rarely (sign in and out), which is exactly what Context handles. A library would add a dependency without a problem to solve. I would revisit it if the shared state grew large or updated often.
14. **Status.** ✅ implemented and tested.
15. **Further reading.** https://react.dev/learn/passing-data-deeply-with-context · https://react.dev/reference/react/useContext

---

# 5. Dependency injection for testing

1. **What it is.** Instead of a function reaching out and grabbing what it needs (the real clock, real randomness), you hand those things in. In tests you hand in fakes. "Injection" just means "passed in from outside".
2. **Why it exists.** Code that calls `Date.now()` directly cannot be tested for "after 5 minutes" without waiting 5 minutes. Code using `Math.random()` gives a different code every run, so you can't assert on it.
3. **How it works internally.** The function takes an options object with optional helpers and uses defaults when none are given: `const now = deps.now ?? Date.now`. Production passes nothing (real clock). A test passes `now: () => state.t` and moves `state.t` forward as it likes.
4. **Where in this project.** `src/services/auth.ts` (`createAuthService({ now, random, log, delayMs })`), `src/auth/SessionContext.tsx` (`auth` and `now` props), and `src/auth/otpRules.ts` (pure functions that take `now` as an argument).
5. **Code walkthrough.** From the test:
   ```ts
   const service = createAuthService({
     now: () => state.t,
     random: () => 0.482913,
     log,
     delayMs: 0,
   });
   ```
   With that, the code is always `482913`, the clock is ours, `log` records instead of printing, and there is no artificial 600 ms delay.
6. **Data flow.** Test sets the fake time -> calls `sendOtp` -> service uses `now()` -> test advances `state.t` by 300 000 -> `verifyOtp` reports `expired`. No real time passes.
7. **Real-world use.** Time, randomness, network, database and payment gateways are injected in nearly every well-tested codebase.
8. **Alternatives.** Mocking whole modules or fake timers in the test runner (e.g. Jest fake timers): exist, not evaluated here. Everything was designed with injection from the start.
9. **Trade-offs.** Fast, deterministic tests and a clean swap point; but a few more parameters and a factory function (`createAuthService`) instead of a simple module.
10. **Common mistakes.** The 600 ms artificial delay made every test slow until `delayMs` became an injectable option (a pre-flight finding). Another: forgetting that a shared module-level `authService` keeps state between tests; build a fresh one per test with `setup()`.
11. **How to test it.** Read `src/services/__tests__/auth.test.ts`. Change a fake input and see which assertion moves.
12. **Security notes.** Injected fakes must never leak into production code paths. Our real default is the real clock and real `Math.random`. Note: `Math.random` is not cryptographically secure; a real server must use a secure random source.
13. **Interview question.** "How do you test code that depends on time?" **Model answer:** Inject the clock. The function takes `now` as a parameter or option and defaults to `Date.now`. Tests pass a controllable function and move time forward instantly, so expiry and cooldown tests are fast and never flaky.
14. **Status.** ✅ implemented and tested.
15. **Further reading.** https://jestjs.io/docs/getting-started · https://jestjs.io/docs/timer-mocks (the alternative) · https://callstack.github.io/react-native-testing-library/

---

# 6. Race conditions (the session load race)

1. **What it is.** A race condition is a bug where the result depends on which of two things finishes first, and you can't control the order.
2. **Why it exists.** Anything asynchronous (reading storage, network calls) finishes later at an unpredictable time.
3. **How it works internally.** At start-up the provider begins `loadSession()` (slow storage read). If the user manages to sign in or sign out before it returns, the late result would overwrite the newer truth: it could erase a fresh sign-in, or bring back a session the user just logged out of. Our fix: a counter (`changeCount`). Load remembers the count when it started; when it finishes it only applies its result if the count has not changed.
4. **Where in this project.** `src/auth/SessionContext.tsx` (`changeCount`, the load effect, `signIn`, `signOut`). Tests: "a late initial load does not overwrite a fresh signIn" and "...does not resurrect a signed-out session" in `SessionContext.test.tsx`.
5. **Code walkthrough.**
   ```tsx
   const startedAt = changeCount.current;
   loadSession().catch(() => null).then((s) => {
     if (!active) return;
     if (changeCount.current === startedAt) setSession(s);
     setIsLoading(false);
   });
   ```
   and in `signIn`: `changeCount.current += 1;` before saving.
6. **Data flow.** t=0 load starts (count 0). t=1 user signs in (count 1). t=2 load returns an old "no session": count is 1, not 0, so it is ignored. The newer sign-in wins.
7. **Real-world use.** Search-as-you-type (an old slow response overwriting a newer one), double-submitted forms, stale caches.
8. **Alternatives.** Cancelling the old request, request IDs, or a state-machine library: exist, not evaluated. The counter was the fix chosen in the review round.
9. **Trade-offs.** Tiny and easy to test, but you must remember to bump the counter in every writer. A new writer that forgets reintroduces the bug.
10. **Common mistakes (real ones here).** The unfixed version had three problems found together in review: a rejected load left `isLoading` stuck forever, wrong-shaped JSON became a session, and the load race itself. Verify and Resend now share an in-flight flag (`useRef`), so a fast double-tap or Verify during Resend returns early.
11. **How to test it.** Make `loadSession` return a promise you resolve by hand, sign in, then resolve it, and assert the session is unchanged. That is what the two race tests do.
12. **Security notes.** The "resurrected session" case is a real security smell: a user logs out and is silently signed in again. The counter stops it in memory; the logout also clears storage.
13. **Interview question.** "Describe a race condition you found and fixed." **Model answer:** On start-up we load the saved session asynchronously. If the user signed in or out before that load finished, the late result overwrote the newer state. A reviewer caught it. I added a change counter bumped by sign-in and sign-out; the load applies its result only if the counter is unchanged, and I wrote two tests that resolve the load late on purpose.
14. **Status.** ✅ implemented and tested.
15. **Further reading.** https://react.dev/learn/synchronizing-with-effects#fetching-data (see the "ignore" pattern for stale responses) · https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises

---

# Phase 1: WHAT WE ARE DOING / WHAT WE ARE NOT DOING

## What we are doing

- Sign in with a mobile number (Indian, +91, 10 digits starting 6-9) or an email address, using a 6-digit code. ✅
- One code screen: 6 boxes, paste allowed, resend after 30 s, expiry 5 min, max 3 resends per 15 min. ✅ (autofill/paste on Android ⚠️ not yet verified on a phone)
- Stay signed in after restarting the app; placeholder Home with Log out. ✅ implemented, ⚠️ not yet verified on a phone
- Dark theme, IBM Plex Sans, checked contrast, 48 dp touch targets. ✅
- All auth behind one replaceable module. ✅
- Unit tests: 5 suites, 47 tests. ✅

## What we are NOT doing (decided in the approved design, 2026-12-09)

- **Real SMS or email delivery.** The code is printed in the terminal. 🗓️ later
- **Google sign-in (FR-1.2).** 🗓️ later
- **PIN or fingerprint lock (FR-1.3).** 🗓️ later
- **Profile setup.** New and returning users are not told apart yet. 🗓️ later
- **Terms and Privacy pages.** The sentence is text only, no links.
- **Light mode.** Dark only.
- **AI/LLM features.** None in this phase.

## Known gaps noticed after the build (retrospective, not in the original design)

- Wrong-code guesses are not limited.
- No automated tests for the screens or `OtpInput`.
- Email validation is loose.
- Not yet verified on an Android phone: Back button, SMS autofill, paste, reopen-stays-signed-in.

---

# Phase 2 (warm glass UI), 2026-12-10

Entries 7 and 8 explain the two new concepts of this phase. Then a short note on design tokens, and the "what we are doing / not doing" block for this phase. Same status marks as above; ⚠️ means "not yet verified" (nobody has checked it on a real phone, or no test or observation records it).

---

# 7. Reanimated (animation on the UI thread)

1. **What it is.** `react-native-reanimated` is an animation library for React Native. Key words: the **JavaScript thread** runs your React code (state, `onPress` handlers, rendering). The **UI thread** is the one that draws the screen on the phone. A **shared value** is a small box holding a number (`useSharedValue(1)`) that both threads can read; you change it with `.value = ...`. `useAnimatedStyle` turns shared values into a style. An **entering animation** (the `entering` prop) plays when a view first appears. A **spring** is a bouncy, physics-style animation (`withSpring`) instead of a fixed-time slide. **Reduced motion** is a phone setting where the user asks for less movement.
2. **Why it exists.** If an animation needs the JavaScript thread for every frame, anything else the app is doing (typing, rendering) can make it stutter. Reanimated moves the per-frame work to the UI thread so the JavaScript thread being busy does not freeze the motion. (This is the library's documented design; we did not measure stutter on a phone.)
3. **How it works internally.** Functions that must run on the UI thread are **worklets**: tiny functions a build step marks so a copy can run there. The callback you give to `useAnimatedStyle` is turned into a worklet automatically. When a shared value changes, the style callback re-runs on the UI thread and the native view is updated, without React re-rendering the component. In Reanimated 4 the worklet machinery is a separate package, `react-native-worklets`, installed next to it. Our project has no `babel.config.js`: Expo's `babel-preset-expo` applies the worklets plugin by itself (Task 1 report).
4. **Where in this project.** Rules and helpers: `src/theme/motion.ts` (durations, the spring, `useReduceMotion`). Users: `src/components/Rise.tsx` (entrance), `PrimaryButton.tsx` (press spring), `SegmentedTabs.tsx` (tab indicator), `TextField.tsx` (focus glow), `OtpInput.tsx` (digit pop, shake), `SuccessTick.tsx` (tick), `HeroCoin.tsx` (launch pulse). Test setup: `jest.setup.js`.
5. **Code walkthrough.** A shared value, a style made from it, and a spring, from `src/components/PrimaryButton.tsx`:
   ```tsx
     const scale = useSharedValue(1);
     const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

     const pressTo = (value: number) => {
       scale.value = reduce ? value : withSpring(value, spring);
     };
   ```
   The entrance animation, from `src/components/Rise.tsx`:
   ```tsx
       <Animated.View
         entering={FadeInDown.duration(motion.enter)
           .delay(delay)
           .easing(Easing.out(Easing.cubic))
           .withInitialValues({ transform: [{ translateY: offset }] })}
       >
   ```
   The shared numbers and the reduced-motion switch, from `src/theme/motion.ts`:
   ```ts
   export const spring = { damping: 18, stiffness: 220, mass: 1 };

   /** True when the system "reduce motion" setting is on. */
   export function useReduceMotion(): boolean {
     return useReducedMotion();
   }
   ```
   `Rise` waits `index * 60` ms, fades in and starts 12 px lower (`withInitialValues`), over 360 ms. Constants are in `motion.ts` (`stagger: 60`, `rise: 12`, `enter: 360`).
6. **Data flow.** Press a button: `onPressIn` calls `pressTo(0.97)`, which sets `scale.value = withSpring(...)`. Reanimated animates the shared value on the UI thread; `useAnimatedStyle` recomputes the `transform` each frame; the view shrinks, then springs back on `onPressOut`. React does not re-render for each frame. Under reduced motion the value is set directly (no spring).
7. **Real-world use.** Press feedback, sliding tab indicators, list item entrances, shake-on-error, bottom sheets and gestures are the standard uses.
8. **Alternatives.** Considered and discussed in the approved design (2026-12-10): React Native's built-in `Animated` (no extra setup, but its animations are driven step by step from the JavaScript thread and can stutter while the app is busy; this is the design's reasoning, not something we measured) and Lottie animation files (dropped: needs designer-made files we do not have). The owner chose Reanimated. Other animation libraries: exist, not evaluated. See ADR-007.
9. **Trade-offs.** Smooth, flexible, ready-made entering and spring helpers; but one more package (`react-native-worklets` is a required companion), one more concept to learn, and Jest cannot run the real thing (see 11). The web preview needed a workaround (see 10a).
10. **Common mistakes (real ones here).** (a) Reanimated's web entering animations left every wrapper `position: absolute` and hidden, so the sign-in screen stacked at the top. Fix (ruling R9): `Rise` renders plain children on web (`Platform.OS === 'web'`), the same path as reduced motion. Cost: the web preview shows no entrance stagger. (b) Tests that pass whether or not the code works: the first reduced-motion test for `Rise` passed either way; a reviewer made it discriminate (a test must fail when you break the code, ruling R6). The reduced-motion tests for the tab and field controls are still weak (open minor in `BUILD_LOG.md`). (c) Android ignores `shadow*` styles, so the focus glow and the active code box are also drawn as a "halo" view behind the field. (d) The tab indicator first drew at position 0 and slid from there; fixed with a layout effect that snaps it before the first paint. (e) Importing `useReducedMotion` straight from Reanimated: components must use `useReduceMotion` from `src/theme/motion.ts`, because the Jest mock of Reanimated always answers "false".
11. **How to test it.** Under Jest Reanimated is replaced by its mock (`jest.setup.js` documents why each stub exists). So tests prove the configuration (delay, duration, which components get an `entering` prop, that `withSpring` is called with the right target, that nothing animates under reduced motion). They do not prove the animation looks smooth. To test a reduced-motion branch, mock our wrapper (`jest.mock('../motion', ...)`), see `src/theme/__tests__/motion.test.tsx`. Real checks: web preview (but entrances are skipped there) and a phone.
12. **Security notes.** Not a security feature, but it is an accessibility one: honouring the system "reduce motion" setting matters to people for whom movement is uncomfortable. Our rules: no animation may delay input or navigation by more than 300 ms; the one deliberate pause (the success tick before Home, `motion.successPause = 300`) keeps the in-flight guard set so a second tap cannot submit twice; nothing loops forever except the launch coin.
13. **Interview question.** "Why Reanimated instead of the built-in `Animated`?" **Model answer:** The owner and I compared them: `Animated` is simpler but is driven from the JavaScript thread, so it can stutter when the app is busy; Reanimated runs the per-frame work on the UI thread and has entering animations and springs built in. The cost is an extra package and setup, and I have not yet measured smoothness on a phone, so I would say "chosen for the design reasons, not yet proven on a device".
14. **Status.** ✅ implemented, with tests that use the Reanimated mock. ✅ Web preview checked by the controller on phone-sized screens (sign-in, code, home; tab indicator slid). ⚠️ Not verified: any animation on a real Android phone or in Expo Go, animation smoothness, the entrance stagger (skipped on web, never seen running anywhere), the digit pop, the shake itself, the success tick pop, the launch pulse, and haptics (web has none).
15. **Further reading.** https://docs.swmansion.com/react-native-reanimated/ · https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/glossary/ (UI thread, worklet) · https://docs.swmansion.com/react-native-worklets/ · https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion (the same idea on the web)

---

# 8. SVG drawing in React Native (radial gradients, the coin)

1. **What it is.** SVG is a way to describe a picture with shapes and numbers (a circle at x, y with radius r, filled with a gradient) instead of pixels. `react-native-svg` draws SVG inside a React Native screen. A **radial gradient** blends colour outward from a centre point; if the outer colour is the same colour at zero opacity, you get a soft glow.
2. **Why it exists.** We had no photos or 3D renders (design non-goal), and a real blur is costly and unreliable on Android in Expo Go. A few drawn shapes give a glow and a coin that look the same on Android and in the web preview, at any screen size, with no image files.
3. **How it works internally.** The `<Svg>` element has a `viewBox` (its own coordinate system, here 0 to 100) that is scaled to fit the element. Inside `<Defs>` we declare gradients with an `id`; a shape uses one with `fill="url(#id)"`. A `<Stop>` is a colour at a position (`offset` 0 to 1). On the web the ids live in the page's single global id space, so two copies of the same component must not share an id.
4. **Where in this project.** `src/components/GlowBackground.tsx` (two big glows behind a screen), `src/components/HeroCoin.tsx` (the rupee coin, plus glass chips), `src/components/useSvgId.ts` (unique ids). Used by all four screens; see `SYSTEM_ARCHITECTURE.md`.
5. **Code walkthrough.** The glow: a radial gradient from orange at half opacity to fully transparent, painted onto a big ellipse. From `GlowBackground.tsx`:
   ```tsx
             <RadialGradient id={accentId} cx="50%" cy="50%" r="50%">
               <Stop offset="0" stopColor={colors.accent} stopOpacity={0.5} />
               <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
             </RadialGradient>
   ```
   ```tsx
           <Ellipse cx={accentX} cy={6} rx={75} ry={34} fill={`url(#${accentId})`} />
           <Ellipse cx={amberX} cy={92} rx={70} ry={32} fill={`url(#${amberId})`} />
   ```
   The coin: a rim circle with a linear gradient, a smaller face circle with a radial gradient, and a `₹` drawn as SVG text. From `HeroCoin.tsx`:
   ```tsx
                 <RadialGradient id={fillId} cx="35%" cy="30%" r="80%">
                   <Stop offset="0" stopColor={colors.accentEnd} />
                   <Stop offset="1" stopColor={colors.accent} />
                 </RadialGradient>
                 <LinearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
                   <Stop offset="0" stopColor="#FFD28A" />
                   <Stop offset="1" stopColor={colors.accent} />
                 </LinearGradient>
               </Defs>
               <Circle cx={50} cy={50} r={48} fill={`url(#${rimId})`} />
               <Circle cx={50} cy={50} r={41} fill={`url(#${fillId})`} />
   ```
   And the id helper that stops two instances clashing, from `useSvgId.ts`:
   ```ts
   export function useSvgId(name: string): string {
     return `${name}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
   }
   ```
6. **Data flow.** The screen renders `<GlowBackground />`; it asks `useSvgId` for two ids; React Native draws the SVG on native, or the browser draws real SVG on web; the ellipses are centred at the corners (top-right orange, lower-left amber; swapped with `variant="mirrored"` on Home) so only part of each glow is visible.
7. **Real-world use.** Icons, charts, logos, badges and gradients that must stay sharp on every screen density.
8. **Alternatives.** Image files (PNG/JPG): the design notes none were available for the coin; not otherwise evaluated. `expo-linear-gradient` draws only straight (linear) gradients; we use it for the button and the avatar, not for glows. Real blur (e.g. `expo-blur`): exists, not evaluated; the design rejected real blur as the assistant's own call (the only thing behind the cards is the smooth glow, and blur is unreliable and costly on Android in Expo Go). Lottie: dropped, needs designer files. Canvas libraries: exist, not evaluated.
9. **Trade-offs.** Crisp, tiny, identical everywhere, easy to tweak numbers; but you place shapes by coordinates (fiddly), and text inside SVG depends on the font loading and the glyph existing.
10. **Common mistakes (real ones here).** (a) Fixed gradient ids: two coins on one web page shared `id="coinFill"`, so the second could paint with the first's gradient; fixed with `useSvgId`. (b) Chips drawn over the coin hid the `₹`; fixed by positioning chips from the coin size and giving them a fixed 112 x 28 size with a one-line label. (c) The hero was wider than a 320 dp phone; checked in the browser at 320 x 568 and it fit (a measurement, not a code change; ruling R10). (d) The decorative art must be hidden from screen readers; `GlowBackground` and `HeroCoin` both set `accessibilityElementsHidden` and `importantForAccessibility="no-hide-descendants"`.
11. **How to test it.** Jest only checks structure: that two coins get two different, clean gradient ids and that chips stay outside the coin's inner 60% (`src/components/__tests__/primitives.test.tsx`). Whether it looks right is a visual check: the web preview at phone size (done by the controller) and a phone (not done).
12. **Security notes.** None in itself. The chip amounts "Food ₹240", "Bills ₹999", "Travel ₹120" are made up and decorative; they are hidden from assistive tech so nobody mistakes them for the user's data.
13. **Interview question.** "How do you make a soft glow in React Native without images or blur?" **Model answer:** Draw an ellipse with an SVG radial gradient that goes from the accent colour at partial opacity to the same colour at zero opacity. It scales to any screen, renders the same on Android and web, and costs almost nothing, unlike a real blur.
14. **Status.** ✅ implemented. ✅ Looked at in the web preview (sign-in at 360 x 640 and 320 x 568, code screen, home). ⚠️ Not verified on a phone, in particular the `₹` glyph in Plus Jakarta Sans 800 inside SVG text on Android.
15. **Further reading.** https://docs.expo.dev/versions/latest/sdk/svg/ · https://github.com/software-mansion/react-native-svg · https://developer.mozilla.org/en-US/docs/Web/SVG/Element/radialGradient

---

# Note: design tokens were remapped in place

Design tokens (colours, spacing, fonts) live in `src/theme/tokens.ts`. For the warm look we did not rename the old keys; we gave them new values and added the new keys beside them. So existing code that says `colors.card` or `colors.cta` picked up the new look without being edited. From `src/theme/tokens.ts`:

```ts
export const colors = {
  background: '#120D0A',
  card: 'rgba(255,255,255,0.06)',
  border: 'rgba(255,255,255,0.14)',
  primary: '#F97316',
  cta: '#F97316',
  onCta: '#1C0D02',
  text: '#FFFFFF',
  muted: '#B8A89A',
  error: '#F87171',
  glass: 'rgba(255,255,255,0.06)',
  glassStrong: 'rgba(255,255,255,0.10)',
  glassBorder: 'rgba(255,255,255,0.14)',
  accent: '#F97316',
  accentEnd: '#F59E0B',
  accentText: '#FB923C',
  onAccent: '#1C0D02',
  success: '#34D399',
};
```

- Old keys kept: `card`, `border`, `primary`, `cta`, `onCta`, plus `radius.md` and `radius.lg`. New keys: `glass`, `glassStrong`, `glassBorder`, `accent`, `accentEnd`, `accentText`, `onAccent`, `success`, `radius.card`, `radius.pill`, and the font keys `display` and `displayBold`.
- Cost (retrospective, our observation): several keys now hold the same value (`primary`, `cta` and `accent` are all `#F97316`), and old names like `cta` no longer say what they mean. Nothing has been cleaned up and no decision about it is recorded.
- Contrast, computed with `src/theme/contrast.ts` against the background `#120D0A`: white 19.3:1, muted `#B8A89A` 8.4:1, accentText `#FB923C` 8.5:1, error `#F87171` 7.0:1; `onAccent` `#1C0D02` on `#F97316` 6.8:1 and on `#F59E0B` 8.8:1. All pass 4.5:1, and `src/theme/__tests__/contrast.test.ts` asserts that for these pairs. That test checks literal hex values, not `colors.*`, so a change to `tokens.ts` would not be caught by it. (The design doc's figure of about 7.6:1 for `onAccent` was wrong; the measured value on `#F97316` is 6.76:1.) Text on glass cards sits on a slightly lighter surface; that exact case is not computed (the glass colour is translucent).

---

# Phase 2 (warm glass UI): WHAT WE ARE DOING / WHAT WE ARE NOT DOING

## What we are doing

- Dark warm palette, Plus Jakarta Sans for headlines and button labels, Inter for everything else, via the same token file. ✅
- A static two-glow background, glass cards (translucent fill and a 1 px border), a drawn rupee coin with three glass chips. ✅
- Motion: staggered entrance, press spring, sliding tab indicator, focus glow, digit pop, wrong-code shake, success tick, launch pulse; all skipped or snapped under reduced motion. ✅ implemented; ⚠️ not verified on a phone
- Haptics (code sent, wrong code, signed in). ✅ implemented and unit tested with a mock; ⚠️ never felt on a device (web has none)
- A "success tick" pause (300 ms) before Home after a correct code. ✅
- Home gets the new look, a "Coming next" card and no fake numbers. ✅
- Tests: 117 total, 116 pass, 1 fails by design (the owner's `isValidIndianMobile` stub), screen tests 20/20, `tsc` clean. ✅

## What we are NOT doing (decided in the approved design, 2026-12-10)

- **Any change to sign-in logic, validation, OTP rules, session storage or navigation rules.** `src/auth/**` and `src/services/**` are untouched.
- **Light mode or a theme switcher.** Dark only.
- **Real blur.** Glass is translucent fill plus border.
- **Photo-real or 3D images.** The illustration is drawn in code.
- **Lottie files and gesture-driven interactions** (swipes, drags).
- **Real charts or numbers on Home.** It stays a placeholder with an honest "Coming next" card.

## Retrospective notes (not in the original design; recorded after the build)

- Entrance animations do not run on web (ruling R9); the web preview shows no stagger.
- The design's motion table says the field cross-fades on the Phone/Email switch. The code does not do this: the tab indicator slides, but the field simply swaps. Not implemented.
- `verify.tsx` has no auto-submit on the sixth digit (ruling R11): the code is checked only when Verify is pressed. Behaviour unchanged from Phase 1.
- The owner's `isValidIndianMobile` exercise is still a stub, so phone sign-in is blocked and every visual check used the Email tab. ⚠️ The phone path is not verified end to end.
- Android shows the focus and active-box glow as a halo view, not a soft shadow (Android ignores `shadow*`).
- Review items left open on purpose are listed in `BUILD_LOG.md` (2026-12-10).
