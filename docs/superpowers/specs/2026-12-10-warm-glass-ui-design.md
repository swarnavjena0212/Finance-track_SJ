# Warm glass UI — design

Date: 2026-12-10 · Status: approved by the owner 2026-12-10 (mockup: docs/design/warm-glass-mockup.png) · Builds on: `2026-12-09-auth-screens-design.md`

## Intent and why

The sign-in feature works, but its screens are flat: one dark colour, solid boxes, no movement. The owner wants the app to feel **rich, not boring, with a smooth flow**, and gave two reference designs (a dark food-ordering app with a warm orange glow, and a light pastel grocery app). The owner chose the **dark, warm-glow** direction (reference 1). This pass is purely visual and motion: the same three screens, the same logic, a much richer look.

## Goals

- The three screens (sign-in, enter code, home) plus the launch loader adopt the warm-glass look: near-black warm background, soft orange/amber glow, frosted-glass cards, pill controls, bold headline with one accent word, a drawn hero illustration.
- Motion makes the flow feel smooth: staggered entrance of each screen's parts, animated tab switch, focus glow on fields, digit "pop" in the code boxes, shake on a wrong code, springy button presses, gentle screen-to-screen transitions.
- Vibration (haptics) on a few important moments only: code sent, wrong code, signed in.
- Learning docs updated for the new concepts (Reanimated, SVG drawing, design tokens change).

## Non-goals

- No new features and no change to sign-in logic, validation, OTP rules, session storage or navigation rules. `src/auth/**` and `src/services/**` are untouched.
- No light mode, no theme switcher.
- No photo-real / 3D-rendered images (none available; the illustration is drawn in code).
- No Lottie files, no gesture-driven interactions (swipes, drags).
- Home stays a placeholder screen in substance; it only gets the new look plus an honest "coming next" card.

## Anti-goals (failure even if it "works")

- Any of the 49 existing tests changes meaning or is deleted to make it pass; any user-visible copy or accessibility label used by tests changes.
- Motion that stutters, blocks typing, or delays the user (no animation may hold up input or navigation by more than ~300 ms).
- Decorative animations that loop forever (only the loading indicator may loop).
- Text contrast below 4.5:1, or touch targets below 48 dp.
- The browser preview (react-native-web) stops working.

## Constraints

- Expo SDK ~58, Expo Router, TypeScript strict, Jest via jest-expo. Install native packages with `npx expo install` so versions match the SDK.
- Must run in Expo Go on Android (no custom native code) and in the web preview.
- Respect the system "reduce motion" setting: entrance and decorative motion are skipped; state changes still show instantly.
- The owner's open exercise: `isValidIndianMobile` in `src/auth/validation.ts` is a `TODO(human)` stub and is uncommitted. Do not touch or commit that file.

## Approaches (decided)

| Approach | Trade-off | Decision |
|---|---|---|
| 1. React Native's built-in `Animated` + small Expo visual packages | No extra setup, but animations run step by step on the JavaScript thread and can stutter while the app is busy | Not chosen |
| **2. Reanimated + the same visual packages** | Animations run on the UI thread, ready-made entrance/layout animations, springs; costs one build-plugin setup and a new concept to learn | **Chosen by the owner** |
| 3. Lottie animation files | Needs designer-made files we don't have | Dropped |

Direction: dark warm glow (A) over light and fresh (B), **chosen by the owner** from side-by-side sketches.

## Visual design

### Palette (replaces the blue/emerald tokens; ADR-005 superseded on colour only)

| Token | Value | Use |
|---|---|---|
| background | `#120D0A` | screen base (warm near-black) |
| glass | `rgba(255,255,255,0.06)` | card / field fill |
| glassStrong | `rgba(255,255,255,0.10)` | chips, pressed glass |
| glassBorder | `rgba(255,255,255,0.14)` | 1 px card border |
| accent | `#F97316` | CTA, active tab, focus |
| accentEnd | `#F59E0B` | CTA gradient end, secondary glow |
| accentText | `#FB923C` | accent word, links on dark (≈8:1) |
| onAccent | `#1C0D02` | text/icons on orange (≈7.6:1) |
| text | `#FFFFFF` | primary text |
| muted | `#B8A89A` | supporting text (≈7.9:1) |
| error | `#F87171` | errors (unchanged) |
| success | `#34D399` | success tick |

Radii grow: field/card 20, pill 999. Spacing scale unchanged. Fonts (owner asked for "more premium and easily readable", 2026-12-10; pairing is my call, shown in the updated mockup):
- **Headlines, button labels, brand name:** Plus Jakarta Sans 700/800, tight letter-spacing (about −0.5) — geometric and premium, like the references.
- **Everything else (body, labels, fields, numbers):** Inter 400/500/600 — built for screens, very readable at small sizes, includes the ₹ sign.
- Digits (code boxes, countdown, phone numbers, amounts) use tabular figures so they don't jump as they change.
- IBM Plex Sans is removed.

### Background glow

A reusable `GlowBackground`: two large soft radial glows (orange top-right, amber lower-left) drawn with SVG radial gradients so they render identically on Android and web. Static — no looping animation.

### Glass

Glass = translucent fill + light 1 px border, **no real blur** (my call: the only thing behind the cards is the smooth glow, so a blur would look almost the same, and blur on Android in Expo Go is unreliable and costly).

### Screens

- **Launch** (`app/index.tsx`): glow background, rupee coin gently pulsing while the session loads (the one allowed loop).
- **Sign-in**: hero illustration (rupee coin drawn in SVG with an amber gradient, and three glass chips floating around it: Food ₹240, Bills ₹999, Travel ₹120 — illustrative, not real data); headline "Track every **rupee**" with the accent word; subtitle unchanged; pill Phone/Email switch with a sliding orange indicator; glass input with an orange focus glow; "Get OTP" as a gradient pill with a circled arrow; a small trust badge at the bottom, "No password needed — sign in with a one-time code" (true today; the Terms line stays).
- **Enter code**: round glass back button with the existing "Change number/email" text; title and "Sent to …"; six glass code boxes — the active box glows orange, each digit pops in, a wrong code shakes the row and turns borders red; resend countdown shown as a small pill; Verify as the gradient pill. On success: a green tick pops, then the app goes home (≤300 ms).
- **Home**: glass profile card with an initial avatar and "Signed in as …" (text unchanged); a "Coming next" glass card saying spending charts are on the way (honest placeholder, no fake numbers); Log out as a glass pill.

### Motion

| Moment | Motion |
|---|---|
| Screen opens | parts fade in and rise 12 px, staggered ~60 ms, total under 500 ms |
| Sign-in → code | slide from right; code → home and log out → sign-in: fade |
| Phone/Email switch | indicator slides (spring); field cross-fades |
| Field focus | border and soft glow fade to orange (~150 ms) |
| Button press | scale to 0.97 and back (spring) |
| Digit typed | box scales 1.0 → 1.08 → 1.0 |
| Wrong code | row shakes horizontally (~300 ms) + error vibration |
| Signed in | tick pops, success vibration, then home |

Haptics (expo-haptics): light impact on code sent; error notification on wrong code; success notification on sign-in. Haptics are no-ops on web.

## Packages (my calls, via `npx expo install`)

- `react-native-reanimated` (and its required companion, e.g. `react-native-worklets`, if the SDK's version needs it) — motion.
- `react-native-svg` — glow and rupee coin.
- `expo-linear-gradient` — CTA gradient.
- `expo-haptics` — vibration.

## Testing

- All 49 existing tests must pass unchanged. Visible copy and accessibility labels stay exactly as they are.
- Jest needs Reanimated's test setup (its official mock/setup) in a Jest setup file.
- New components get light render tests where they carry behaviour (e.g. the tab indicator still exposes the selected tab; OtpInput still reports its value). Pure decoration is not unit-tested.
- `npx tsc --noEmit` clean; `npx expo export --platform web` succeeds.
- Visual check in the phone-size browser preview: each screen, the tab switch, a wrong code, success to home, log out.
- On-device check stays the owner's job (haptics, animation smoothness on Android).

## Docs

Update the learning docs per the documentation system: handbook entries for Reanimated (UI thread vs JS thread, shared values, entering animations) and SVG drawing; ADR-007 (Reanimated over Animated/Lottie) and ADR-008 (warm palette, superseding ADR-005's colours); glossary terms; BUILD_LOG entry; checkpoint questions.

## Decisions after the builder check (my calls, marked for the owner)

1. **Owner's open exercise.** `src/auth/validation.ts` holds the owner's `TODO(human)` stub (uncommitted, returns `false`). Builders never edit, stash or commit it. Consequences: phone sign-in is blocked in the preview, so every visual check uses the **Email** tab; the `isValidIndianMobile` cases in `validation.test.ts` fail by design. The test gate is therefore: every suite passes except those stubbed cases, and their failure count must not grow. When the owner finishes the exercise, all tests must pass.
2. **Success tick before home.** A small, guarded change to `app/verify.tsx` control flow is allowed: after a successful sign-in, show the tick and fire the success haptic, then `dismissAll` + `replace('/home')` after at most 300 ms (hard cap). The existing in-flight guard stays set during that pause, so no double submit, resend or second verify can start. No other logic in the screens changes.
3. **Reanimated setup is a gate.** The plan opens with a short setup task: install with `npx expo install`, add whatever Babel/worklets configuration the installed version documents, add the Jest setup, and prove one animation renders in Jest, the web export and the web preview. If Reanimated cannot work in Expo Go/web on this SDK, stop and ask the owner — no silent fallback to the built-in `Animated`.
4. **Reduce motion.** When the system asks for reduced motion: entrance animations, the launch pulse, the digit pop and the shake are skipped; the tab indicator and focus glow snap to their end state; red borders, the tick and haptics still happen.
5. **System chrome.** `app.json` splash and Android adaptive-icon background, the status bar and the Stack `contentStyle` all move to the new background `#120D0A` so there is no colour seam on launch. Per-screen Stack transitions are set as in the motion table; on web, a fade or no transition is acceptable.
6. **Trust badge wording.** Changed to "No password needed — sign in with a one-time code", which is true now ("your data stays on your phone" would stop being true once a real backend exists).
7. **Illustration accessibility.** The hero illustration (coin and chips) is decorative and hidden from screen readers; its made-up amounts are never exposed as text to assistive tech or tests.
8. **Stable contract.** Every existing user-visible string and accessibility label stays exactly as it is, whether or not a test covers it today. New text (badge, home cards, headline accent split) is additive; the headline's accessible label still reads "Track every rupee".

## Left to the builder

Exact component split and file names, animation curves and durations within the table above, chip positions in the illustration, and whether the launch pulse uses scale or opacity.
