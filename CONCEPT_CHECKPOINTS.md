# Concept Checkpoints (no answers here on purpose)

Try each one from memory first, then check the code and `LEARNING_HANDBOOK.md`. Write your answers down; explaining out loud counts.

---

## 1. Expo and Expo Router

**Beginner**
1. What does Expo give you that plain React Native does not?
2. In Expo Router, what does a file called `app/verify.tsx` become?
3. What is a "navigation stack" and what does Back do to it?

**Intermediate**
4. Why does `app/index.tsx` redirect instead of showing content?
5. After sign-in we call `dismissAll()` and then `replace('/home')`. What would the user experience if we only called `push('/home')`?

**Exercise.** Add a new screen `app/about.tsx` that shows the text "About". Reach it by typing its address in the web preview. Then explain why you did not need to register it anywhere.

**Scenario.** A tester says: "I log in, press Android Back, and I'm on the sign-in screen again." Where in the code would you look first, and what two things must be true for this not to happen?

---

## 2. Passwordless OTP auth

**Beginner**
1. What is an OTP and why does it expire?
2. Why does the app stop you from asking for unlimited codes?
3. What is the difference between the 30-second cooldown and the 3-per-15-minutes limit?

**Intermediate**
4. A 6-digit code has 1,000,000 possibilities. Why is "no limit on wrong guesses" still a problem?
5. Why does one sign-in screen serve both new and returning users?

**Exercise.** Change the code lifetime to 2 minutes by editing one constant. Which test now fails, and why? Fix the test, not the logic.

**Scenario.** You press "Get OTP" a second time within 30 seconds. What should the user see, and which file decides that?

---

## 3. SecureStore (and the web fallback)

**Beginner**
1. What is stored on the device after sign-in?
2. What does "encrypted at rest" mean?
3. Why does the web preview use something different?

**Intermediate**
4. What happens at start-up if the stored text is not valid JSON, or is valid JSON of the wrong shape? Which function handles it?
5. Why is the unencrypted web fallback acceptable today, and what change would make it unacceptable?

**Exercise.** In the browser dev tools, find the saved session in localStorage. Edit it by hand to break its shape, reload, and describe what the app does.

**Scenario.** Your manager asks, "Is the user's login safe on the phone?" Give an honest answer, including what you have and have not verified.

---

## 4. React Context (SessionProvider / useSession)

**Beginner**
1. What problem does Context solve compared with passing props down?
2. What does `useSession()` return?
3. Why does `useSession` throw an error outside the provider?

**Intermediate**
4. Why is `value` wrapped in `useMemo` and the functions in `useCallback`?
5. Why does the provider hold `isLoading` as well as `session`?

**Exercise.** Make the Home screen also show the time of sign-in using `session.signedInAt` and the helper in `src/utils/time.ts`.

**Scenario.** A new screen needs to know whether the user is signed in. List the exact steps, and say which files you would NOT need to touch.

---

## 5. Dependency injection for testing

**Beginner**
1. What does "injecting the clock" mean?
2. Why can't a test wait a real 5 minutes?
3. What does `delayMs: 0` do in the auth service tests?

**Intermediate**
4. `createAuthService` has defaults (`Date.now`, `Math.random`). Why defaults, and what would break without them?
5. How does `SessionProvider` accept `auth` and `now` as props, and what does that let a test do?

**Exercise.** Re-implement `isValidIndianMobile` in `src/auth/validation.ts` from scratch (delete the body, keep the signature); the tests in `src/auth/__tests__/validation.test.ts` check you. Then add one test case of your own that you think is missing.

**Scenario.** A test for "code expires after 5 minutes" is flaky: it passes in the morning and fails sometimes. What is the likely cause, and how do you remove it?

---

## 6. Race conditions (the session load race)

**Beginner**
1. In your own words, what is a race condition?
2. What two things were racing in the session bug?
3. What did the user see when loading failed before the fix?

**Intermediate**
4. How does `changeCount` stop an old load from overwriting a new sign-in?
5. Why is `active` (set false in the effect cleanup) not enough on its own?

**Exercise.** Write down, as a timeline with timestamps, the exact order of events in the "late load resurrects a signed-out session" scenario. Then look at the test for it and check your timeline matches.

**Scenario.** On the verify screen, a fast user double-taps Verify. Describe what could happen, which minor issue in `BUILD_LOG.md` this relates to, and how you might guard against it.

---

# Phase 2 (warm glass UI), added 2026-12-10

---

## 7. Reanimated (animation on the UI thread)

**Beginner**
1. What is the difference between the JavaScript thread and the UI thread, and which one do you want a per-frame animation to depend on?
2. What is a shared value, and how is changing `scale.value` different from calling `setState`?
3. What does "reduced motion" mean, and which parts of this app still happen when it is on?

**Intermediate**
4. `Rise` returns plain children on web and under reduced motion. Why does the web case exist, and what does it cost the web preview?
5. The Jest setup replaces Reanimated with a mock. What can the tests in `primitives.test.tsx` and `controls.test.tsx` prove about the animations, and what can they not?

**Exercise.** In `src/theme/motion.ts` change `stagger` from 60 to 120. Predict which tests (if any) fail before you run `npm test`, run them, and explain the result. Then say where you would have to look to *see* the change, and why the web preview is not that place.

**Scenario.** You add a new screen and wrap its parts in `Rise`. In the web preview the whole screen collapses to the top with everything stacked, but it looks fine in the tests. Where would you look first, what is the cause in this project, and how was it handled for the existing screens?

---

## 8. SVG drawing in React Native

**Beginner**
1. What does a `viewBox` do?
2. What makes a radial gradient look like a glow instead of a coloured disc?
3. Why is the hero illustration hidden from screen readers, and which two props do that?

**Intermediate**
4. Two `HeroCoin`s on one web page used to share gradient ids. What would the user have seen, and what does `useSvgId` change?
5. Why does the glow background use `preserveAspectRatio="none"` with a 0 to 100 `viewBox`, and what is the trade-off?

**Exercise.** In `GlowBackground.tsx` move the amber glow to the lower middle of the screen and make it larger. Check it in the web preview at phone size on both the sign-in and home screens (home uses the mirrored variant). Write down what you had to adjust for the mirrored case.

**Scenario.** A teammate says: "Let's make the glow real with a blur effect, it will look nicer." Using ADR-008, write the answer you would give, including what has and has not been tested.
