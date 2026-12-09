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
