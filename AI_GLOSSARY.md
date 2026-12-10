# Glossary (Phase 1: sign-in), in the order terms appeared

**Honest note first:** this phase has no AI or LLM feature inside the app. The "AI" part of the project so far is how it was built: an AI assistant (Claude Code) wrote code under supervision, using helper agents and reviews. Those process terms are included at the end. AI features (e.g. reading receipts) come in a later phase.

## About the product and the plan

- **PRD (Product Requirements Document):** the written list of what the product must do. Our sign-in rules (FR-1.1, FR-1.4, FR-1.5) come from it.
- **FR-x.y:** "Functional Requirement" number in the PRD. A label so we can point at one rule.
- **Phase:** a slice of the product built and finished on its own. Phase 1 = sign-in only.
- **Non-goal:** something we decided NOT to do in this step, written down so nobody wonders.
- **Prototype:** a quick first try. The earlier Python/Streamlit receipt-upload app was a prototype; we started the repo fresh for this PRD.
- **Git bundle:** one file holding a whole git history. The old prototype history is kept in one, outside this repo.

## Authentication ideas

- **Authentication:** proving who you are.
- **Passwordless:** signing in without a password.
- **OTP (One-Time Password):** a short code that works once, for a short time. Ours is 6 digits.
- **Expiry (TTL, time to live):** how long a code stays valid. Ours: 5 minutes.
- **Rate limiting:** capping how often something may be done, to stop abuse. Ours: at most 3 resends in 15 minutes.
- **Cooldown:** a forced pause between two actions. Ours: 30 seconds between codes.
- **Session:** the app's memory that you are signed in, so you don't sign in again each launch.
- **Normalize:** clean input into one standard form (e.g. `+91 98765-43210` becomes `9876543210`).
- **Validation:** checking input is acceptable (10 digits, starts with 6-9).
- **Regex (regular expression):** a compact pattern for matching text, used in validation.
- **Mock / fake service:** a stand-in that behaves like the real thing without doing the real thing (no real SMS).
- **Seam:** one place in the code where a part can be swapped out. Our seam is `src/services/auth.ts`.
- **Accessible authentication (WCAG 2.2):** an accessibility rule: do not make people remember or retype things in ways that exclude them, so we allow paste in the code boxes.
- **SMS autofill:** Android offering the code from a text message into the field.

## Tools and frameworks

- **React Native:** build phone apps with React (JavaScript/TypeScript).
- **Expo:** a toolkit on top of React Native that handles setup, building and running.
- **Expo Go:** a phone app that runs your Expo project live, without building an installable app.
- **SDK:** Software Development Kit, a bundle of tools and libraries (Expo SDK 58 here).
- **TypeScript:** JavaScript plus types, so many mistakes are caught before running.
- **Expo Router:** navigation where each file in `app/` is a screen and the file name is its address.
- **File-based routing:** the folder structure defines the screens.
- **Navigation stack:** the pile of screens you have visited; Back removes the top one.
- **Route / href:** a screen's address, like `/home`.
- **Redirect:** immediately send the user to another screen.
- **Component:** a reusable piece of screen (a button, a text field).
- **Props:** the inputs you give a component.
- **State (`useState`):** a value the screen remembers and re-draws when it changes.
- **Hook:** a React function starting with `use` (useState, useEffect, useSession).
- **Effect (`useEffect`):** code that runs after drawing, e.g. a timer or loading data.
- **Provider / Context:** a way to share a value (like the session) with every screen without passing it by hand.
- **react-native-web:** lets the same app run in a browser for previewing.
- **localStorage:** the browser's simple key-value storage. Not encrypted.
- **SecureStore (expo-secure-store):** phone storage backed by the system's encrypted keystore.
- **Encryption at rest:** data stored scrambled so other apps cannot read it.
- **JSON:** a text format for data (`{"kind":"phone"}`), used to save the session.
- **npm / package:** the tool and the library bundles we install.
- **Dev dependency:** a package only needed while developing (tests), not shipped.

## Design

- **Design tokens:** named values (colours, spacing, fonts) kept in one file so screens never hard-code them.
- **Palette:** the set of colours.
- **Contrast ratio:** how different text colour is from its background, as a number. WCAG asks for at least 4.5:1 for normal text. Our button text is 4.7:1 (white would have been 3.8:1, which fails).
- **WCAG:** Web Content Accessibility Guidelines, the standard for accessible design.
- **Touch target:** the tappable area; we use at least 48 dp.
- **dp:** density-independent pixel, a screen size unit that looks the same on every phone.
- **Dark theme:** light text on a dark background. The only theme in Phase 1.
- **Segmented tabs:** a switch with side-by-side options (Phone / Email).
- **UI/UX Pro Max:** a design-advice tool we used to choose colours and fonts.
- **Mobbin:** a library of real app screenshots for inspiration. Blocked by a paywall, so skipped.

## Testing and engineering practice

- **Unit test:** a small automatic check of one piece of code.
- **Jest / jest-expo:** the test runner and its Expo setup.
- **TDD (Test-Driven Development):** write the failing test first, then the code to pass it.
- **Dependency injection (DI):** pass a part's helpers in from outside instead of letting it grab them itself (e.g. pass a fake clock).
- **Injected clock / random:** a `now()` and `random()` you hand in, so tests control time and "random" numbers.
- **Mock (`jest.fn`):** a fake function that records how it was called.
- **Race condition:** a bug where the result depends on which of two things finishes first.
- **Async / Promise:** work that finishes later; a Promise is the "I'll give you the result later" object.
- **Type check (`tsc --noEmit`):** run TypeScript's checker without producing files.
- **Edge case:** an unusual input (empty string, exactly 5 minutes).
- **Commit / branch:** a saved snapshot in git / a separate line of work (`feat/auth-screens`).

## How this was built

- **Subagent:** a helper AI given one focused job with its own fresh context.
- **Subagent-driven development:** one builder subagent and one reviewer subagent per task.
- **Code review:** a second reader checks the work against the spec and hunts for bugs.
- **Spec (design doc):** the written, approved description of what to build.
- **Plan:** the step-by-step task list made from the spec.
- **Ruling:** a recorded decision when the plan was unclear.
- **Learn by Doing:** the owner writes a small piece (phone validation) themselves.

---

# Glossary (Phase 2: warm glass UI, 2026-12-10), in the order terms appeared

The AI/LLM note from above still holds: no AI feature is inside the app. (Contrast ratio was already defined under "Design"; it is not repeated.)

## Look

- **Glassmorphism:** a design style of frosted-glass looking panels. Ours is the cheap version: a translucent white fill plus a thin light border, with no real blur.
- **Glass (our token names):** `glass`, `glassStrong` and `glassBorder` in `tokens.ts`.
- **Radial gradient:** a colour blend that spreads outward from a centre point. With the outer colour at zero opacity it makes a soft glow.
- **SVG (Scalable Vector Graphics):** a picture described by shapes and numbers rather than pixels, so it stays sharp at any size. `react-native-svg` draws it.
- **viewBox:** the private coordinate system an SVG is drawn in (ours is 0 to 100), scaled to fit.
- **Accent colour:** the one bright colour used for the main action and highlights (orange here).
- **Tabular figures (`tabular-nums`):** digits that all have the same width, so a countdown or code does not jiggle as numbers change.

## Motion

- **JavaScript thread:** where your React code runs (state, handlers, rendering).
- **UI thread:** the thread that draws the screen. Animations that run here keep going even when the JavaScript thread is busy.
- **Reanimated:** the animation library we chose (ADR-007).
- **Worklet:** a small function marked so it can run on the UI thread; `useAnimatedStyle` callbacks are worklets.
- **Shared value:** a box holding a number that both threads can read; changing `.value` can drive an animation without re-rendering React.
- **Spring animation:** motion that follows spring physics (speed up, overshoot slightly, settle) instead of a fixed-time slide.
- **Entering animation:** an animation that plays when a view first appears (our `Rise` fade-and-lift).
- **Stagger:** starting a list of animations one after another with a small gap (60 ms here), so parts appear in sequence.
- **Reduced motion:** a system setting where the user asks for less movement. We skip entrances, the launch pulse, the digit pop and the shake; the red borders, the tick and haptics still happen.
- **Lottie:** animations exported from design tools as small files and played in the app. Considered and dropped (needs designer files).

## Feel

- **Haptics:** vibration feedback from the phone's motor, used for a few key moments (code sent, wrong code, signed in). `expo-haptics`; it does nothing on web.
- **Halo (our word):** a translucent orange view drawn behind a field or code box to fake a glow on Android, which ignores `shadow*` styles.
