# Warm Glass UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the launch, sign-in, enter-code and home screens in the approved warm dark glass look, with smooth Reanimated motion and a few haptics, without changing sign-in behaviour.

**Architecture:** Keep the existing token names in `src/theme/tokens.ts` but remap their values to the warm palette (so every file recolours at once), then add new tokens. New visual primitives (glow, glass card, entrance wrapper, coin illustration) live in `src/components/`, motion constants and the reduced-motion hook in `src/theme/motion.ts`, haptics in `src/utils/haptics.ts`. Existing components are restyled in place with identical props and accessibility; screens swap in the new pieces. `src/auth/**` and `src/services/**` are not touched.

**Tech Stack:** Expo SDK ~58, @expo-google-fonts/inter + @expo-google-fonts/plus-jakarta-sans, Expo Router, React Native 0.88, TypeScript strict, react-native-reanimated (+ worklets if required), react-native-svg, expo-linear-gradient, expo-haptics, Jest (jest-expo) + @testing-library/react-native.

**Spec:** `docs/superpowers/specs/2026-12-10-warm-glass-ui-design.md` (mockup: `docs/design/warm-glass-mockup.png`)

## Global Constraints

- Install native packages only with `npx expo install <pkg>` (SDK-matched versions). No other new dependencies.
- Must run in Expo Go on Android and in the web preview (`npx expo start --web`). No custom native code.
- Do not edit, stash, reset or commit `src/auth/validation.ts` (the owner's uncommitted `TODO(human)` exercise). Never `git add -A` / `git add .`; add files by name.
- Do not modify anything under `src/auth/**` or `src/services/**`.
- Every existing user-visible string and accessibility label stays exactly as it is (e.g. "Track every rupee", "All your UPI apps, one clear picture.", "Mobile number", "Email address", "Get OTP", "Verify", "Change number", "Change email", "Enter the code", "Resend code", "Code expires in 5 minutes", "Log out", "By continuing you agree to the Terms and Privacy policy", "6-digit code", all error messages). New text is additive only.
- Palette (exact): background `#120D0A`, glass `rgba(255,255,255,0.06)`, glassStrong `rgba(255,255,255,0.10)`, glassBorder `rgba(255,255,255,0.14)`, accent `#F97316`, accentEnd `#F59E0B`, accentText `#FB923C`, onAccent `#1C0D02`, text `#FFFFFF`, muted `#B8A89A`, error `#F87171`, success `#34D399`.
- Radii: field/card 20, pill 999. Spacing scale unchanged.
- Fonts: Plus Jakarta Sans 700/800 for headlines, button labels and the brand name (letter-spacing about −0.5 on headlines); Inter 400/500/600 for all other text; digits (code boxes, countdown, phone numbers, amounts) use `fontVariant: ['tabular-nums']`. IBM Plex Sans is removed.
- Text contrast ≥ 4.5:1; touch targets ≥ 48 dp (`touchTarget`).
- No animation loops forever except the launch loader. No animation delays input or navigation by more than 300 ms. Screen entrance total < 500 ms, stagger ~60 ms, rise 12 px.
- Reduced motion (system setting): skip entrances, launch pulse, digit pop and shake; tab indicator and focus glow snap; red borders, tick and haptics still happen.
- Glass = translucent fill + 1 px light border; no real blur.
- Hero illustration (coin + chips "Food ₹240", "Bills ₹999", "Travel ₹120") is hidden from screen readers.
- New copy: trust badge "No password needed — sign in with a one-time code"; home: "Welcome in", "Your money, in focus", "Coming next", "Your spending at a glance", "Charts by app and category arrive in the next update."; launch: "Opening your account…".
- Test gate: `npm test` passes except the `isValidIndianMobile` cases in `src/auth/__tests__/validation.test.ts`, which fail by design while the owner's stub is in place; that failure count must not grow. `npx tsc --noEmit` clean. `npx expo export --platform web --output-dir <temp dir outside repo>` succeeds (delete the output).
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.

## Review Focus

1. **Fast typing or pasting in the code boxes while animations run** — every keystroke and paste reaches `onChange` with the exact value; the pop animation never drops or delays a digit. Pinned in Task 4.
2. **Tapping Verify, Resend or Back during the success pause** — no second `signIn`, no second navigation, user ends on `/home` once. Pinned in Task 6.
3. **Reduced motion turned on** — selected tab, focus, error borders and error text are still shown (only movement is skipped). Pinned in Tasks 3 and 4.
4. **Web preview** — haptics and native-only APIs are no-ops on web and never throw. Pinned in Task 1.
5. **Short phone with the keyboard open (360×640)** — the hero must not push the field and "Get OTP" out of reach; the screen still scrolls to them. Checked in Task 5's preview step.

---

### Task 1: Foundation — packages, tokens, motion, haptics

**Files:**
- Modify: `package.json` (via `npx expo install`; uninstall `@expo-google-fonts/ibm-plex-sans`), `app.json`, `src/theme/tokens.ts`, `app/_layout.tsx` (load the Inter and Plus Jakarta Sans weights below instead of IBM Plex; status bar unchanged)
- Create: `babel.config.js` only if the installed Reanimated version's docs require it; `jest.setup.js` (Reanimated test setup) and register it in `package.json` `jest.setupFiles`/`setupFilesAfterEach` as Reanimated documents
- Create: `src/theme/contrast.ts`, `src/theme/motion.ts`, `src/utils/haptics.ts`
- Test: `src/theme/__tests__/contrast.test.ts`, `src/utils/__tests__/haptics.test.ts`, `src/theme/__tests__/motion.test.tsx`

**Interfaces:**
- Produces:
  - `colors` keeps every existing key with new values — `background:'#120D0A'`, `card:'rgba(255,255,255,0.06)'`, `border:'rgba(255,255,255,0.14)'`, `primary:'#F97316'`, `cta:'#F97316'`, `onCta:'#1C0D02'`, `text:'#FFFFFF'`, `muted:'#B8A89A'`, `error:'#F87171'` — plus new keys `glass`, `glassStrong`, `glassBorder`, `accent`, `accentEnd`, `accentText`, `onAccent`, `success` (values from Global Constraints).
  - `radius` becomes `{ md: 10, lg: 16, card: 20, pill: 999 }`; `fonts` becomes `{ regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', display: 'PlusJakartaSans_800ExtraBold', displayBold: 'PlusJakartaSans_700Bold' }` (keys `regular`/`medium` keep existing call sites working).
  - `contrastRatio(foreground: string, background: string): number` (hex `#RRGGBB` only; WCAG relative luminance).
  - `motion` constants: `{ stagger: 60, rise: 12, enter: 360, quick: 150, shake: 300, successPause: 300 }`; `spring` config object for presses/indicator.
  - `useReduceMotion(): boolean` (wraps Reanimated's `useReducedMotion`).
  - `haptics.tap(): void`, `haptics.success(): void`, `haptics.error(): void` — no-ops when `Platform.OS === 'web'`, never throw.

- [ ] **Step 1: Install packages**

Run: `npx expo install react-native-reanimated react-native-svg expo-linear-gradient expo-haptics @expo-google-fonts/inter @expo-google-fonts/plus-jakarta-sans`, then `npm uninstall @expo-google-fonts/ibm-plex-sans` (add `react-native-worklets` if the resolved Reanimated version lists it as a required peer). Then add any Babel/Jest setup the installed Reanimated docs require.
Expected: install succeeds; `npm test` still shows only the stubbed validation failures.

- [ ] **Step 2: Write the failing tests**

```ts
// src/theme/__tests__/contrast.test.ts
import { contrastRatio } from '../contrast';
test('known pair', () => expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 0));
test.each([
  ['#FFFFFF', '#120D0A'], ['#B8A89A', '#120D0A'], ['#FB923C', '#120D0A'],
  ['#1C0D02', '#F97316'], ['#1C0D02', '#F59E0B'], ['#F87171', '#120D0A'],
])('%s on %s is at least 4.5:1', (fg, bg) => expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5));

// src/utils/__tests__/haptics.test.ts — mock expo-haptics
// 'calls expo-haptics on native' : Platform.OS='android' → haptics.success() calls notificationAsync(Success)
// 'is a no-op on web'            : Platform.OS='web'     → tap/success/error call nothing and do not throw
// 'swallows rejections'          : impactAsync rejects    → haptics.tap() does not throw / no unhandled rejection

// src/theme/__tests__/motion.test.tsx
// 'renders an Animated.View under Jest' : render a component using useSharedValue + useAnimatedStyle → no crash (proves Reanimated setup)
```

- [ ] **Step 3: Run to verify they fail**

Run: `npx jest src/theme src/utils`
Expected: FAIL — modules not found.

- [ ] **Step 4: Implement `contrast.ts`, `motion.ts`, `haptics.ts`; remap `tokens.ts`; `app.json` adaptive-icon `backgroundColor` → `#120D0A` and add `"backgroundColor": "#120D0A"` at the expo root; load the 700 font in `_layout.tsx`.**

- [ ] **Step 5: Verify**

Run: `npx jest src/theme src/utils` → PASS. `npm test` → only the stubbed validation cases fail. `npx tsc --noEmit` → clean. `npx expo export --platform web --output-dir <temp>` → succeeds.
**Gate:** if Reanimated cannot render in Jest or the web export, stop and report to the controller (no fallback to `Animated`).

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json app.json app/_layout.tsx src/theme src/utils jest.setup.js [babel.config.js]
git commit -m "feat: warm palette, motion and haptics foundation"
```

---

### Task 2: Visual primitives — glow, glass, entrance, coin

**Files:**
- Create: `src/components/GlowBackground.tsx`, `src/components/GlassCard.tsx`, `src/components/Rise.tsx`, `src/components/HeroCoin.tsx`
- Test: `src/components/__tests__/primitives.test.tsx`

**Interfaces:**
- Consumes: `colors`, `radius`, `motion`, `useReduceMotion` (Task 1).
- Produces:
  - `GlowBackground({ variant?: 'default' | 'mirrored' }): JSX.Element` — absolute-fill, `pointerEvents="none"`, two static SVG radial glows (accent top-right ~0.5 opacity at centre, accentEnd lower-left ~0.3); `mirrored` swaps sides (home).
  - `GlassCard({ children, style?, radiusSize?: 'card' | 'pill' }): JSX.Element` — glass fill + glassBorder.
  - `Rise({ index, children }: { index: number; children: ReactNode }): JSX.Element` — entering fade + rise `motion.rise` px, delay `index * motion.stagger`; renders children with no animation when reduce motion is on.
  - `HeroCoin({ size?: number; showChips?: boolean; pulse?: boolean }): JSX.Element` — SVG coin (amber gradient, "₹"), optional three glass chips (Food ₹240 / Bills ₹999 / Travel ₹120 with icons), optional gentle pulse (launch only, off under reduce motion); whole subtree hidden from accessibility (`accessibilityElementsHidden` + `importantForAccessibility="no-hide-descendants"`).

- [ ] **Step 1: Write the failing tests**

```tsx
// primitives.test.tsx
// 'GlowBackground renders and ignores touches': render → root has pointerEvents 'none'
// 'GlassCard renders children': getByText('inside')
// 'Rise renders children immediately when reduce motion is on': mock useReduceMotion → true; getByText('hello') visible
// 'HeroCoin hides its chips from screen readers':
//    render(<HeroCoin showChips />); expect(screen.queryByText('Food ₹240')).toBeNull();
//    expect(screen.getByText('Food ₹240', { includeHiddenElements: true })).toBeTruthy();
```

- [ ] **Step 2: Run to verify they fail** — `npx jest src/components/__tests__/primitives.test.tsx` → FAIL (modules missing).
- [ ] **Step 3: Implement the four components** per Interfaces.
- [ ] **Step 4: Verify** — the test file PASSES; `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** — `git add src/components/GlowBackground.tsx src/components/GlassCard.tsx src/components/Rise.tsx src/components/HeroCoin.tsx src/components/__tests__/primitives.test.tsx` → `feat: glow, glass, entrance and coin primitives`

---

### Task 3: Restyle controls — button, tabs, text field

**Files:**
- Modify: `src/components/PrimaryButton.tsx`, `src/components/SegmentedTabs.tsx`, `src/components/TextField.tsx`, `src/components/ErrorLine.tsx` (colour only if needed)
- Test: `src/components/__tests__/controls.test.tsx`

**Interfaces:**
- Consumes: Task 1 tokens/motion/`useReduceMotion`, `expo-linear-gradient`.
- Produces (props unchanged unless listed):
  - `PrimaryButton({ title, onPress, loading?, disabled?, variant?: 'gradient' | 'glass', icon?: keyof typeof Ionicons.glyphMap })` — `gradient` (default): accent→accentEnd pill, title left in `onAccent` bold, 40 px dark circle with arrow-right icon on the right; press springs to scale 0.97; loading shows a spinner in place of the arrow, label stays. `glass`: glass pill, white text, optional `icon?: keyof typeof Ionicons.glyphMap` shown before the title (used by Log out). Accessibility label/role/state exactly as today.
  - `SegmentedTabs({ options, selected, onChange, icons?: (keyof typeof Ionicons.glyphMap)[] })` — pill track (glass), orange indicator that springs to the selected segment (snaps under reduce motion), selected text `onAccent`, others `muted`. Tab roles/labels/selected state unchanged.
  - `TextField` — glass field, radius `card`, border and outer glow animate to accent on focus (~150 ms, snap under reduce motion), error border stays `error` and wins over focus. Props unchanged.

- [ ] **Step 1: Write the failing tests**

```tsx
// controls.test.tsx
// 'PrimaryButton keeps its accessible name and busy state':
//    render(<PrimaryButton title="Get OTP" onPress={fn} loading />)
//    getByRole('button', { name: 'Get OTP' }) has accessibilityState { disabled: true, busy: true }
// 'PrimaryButton calls onPress once per tap': fireEvent.press → fn called 1 time
// 'SegmentedTabs reports the selected tab': options ['Phone','Email'], selected 1 →
//    getByRole('tab', { name: 'Email' }).props.accessibilityState.selected === true
// 'SegmentedTabs still reports selection with reduce motion on' (Review Focus 3): mock useReduceMotion → true; same assertion
// 'TextField shows its error with reduce motion on' (Review Focus 3): error="Enter a full email, like name@gmail.com" → getByText(that message)
```

- [ ] **Step 2: Run to verify they fail** — `npx jest src/components/__tests__/controls.test.tsx` → FAIL on the new assertions that depend on new props/behaviour (at minimum the reduce-motion mock import).
- [ ] **Step 3: Implement the restyles** per Interfaces.
- [ ] **Step 4: Verify** — file PASSES; full `npm test` only stubbed failures; `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** — `feat: gradient button, sliding tabs and glowing fields`

---

### Task 4: Restyle the code boxes

**Files:**
- Modify: `src/components/OtpInput.tsx`
- Test: `src/components/__tests__/OtpInput.test.tsx`

**Interfaces:**
- Consumes: Task 1 tokens/motion/`useReduceMotion`, `haptics`.
- Produces: `OtpInput({ value, onChange, length?, error?, shakeKey?: number })` — glass boxes (radius 14, height ≥ 52), active box accent border + soft accent glow + scale 1.06; each newly filled box pops 1.0→1.08→1.0; when `shakeKey` changes to a new number the row shakes horizontally over `motion.shake` ms (skipped under reduce motion). Error turns borders `error`. `handleChange` logic, hidden `TextInput` props and accessibility label `${length}-digit code` unchanged.

- [ ] **Step 1: Write the failing tests**

```tsx
// OtpInput.test.tsx (input found by getByLabelText('6-digit code'))
// 'pasting a spaced code into full boxes keeps the new code':
//    value '111111', changeText '111111482 913' → onChange('482913')
// 'fast typing reports every value in order' (Review Focus 1):
//    controlled wrapper; changeText '4','48','482','4829' in quick succession →
//    onChange calls exactly ['4','48','482','4829']
// 'an extra keypress on full boxes is ignored': value '123456', changeText '1234567' → onChange('123456')
// 'shows the error and keeps red borders with reduce motion on' (Review Focus 3):
//    mock useReduceMotion → true; error="That code doesn't match. Try again." → getByText(it)
// 'changing shakeKey does not change the value': rerender with shakeKey 1 → no onChange call
```

- [ ] **Step 2: Run to verify they fail** — `npx jest src/components/__tests__/OtpInput.test.tsx` → FAIL (at least `shakeKey` / reduce-motion mock).
- [ ] **Step 3: Implement the restyle and animations.**
- [ ] **Step 4: Verify** — file PASSES; `npm test` only stubbed failures; `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** — `feat: glass code boxes with pop and shake`

---

### Task 5: Launch, sign-in and transitions

**Files:**
- Modify: `app/index.tsx`, `app/sign-in.tsx` (presentation only), `app/_layout.tsx` (Stack animations)

**Interfaces:**
- Consumes: Tasks 1–3 components (`GlowBackground`, `Rise`, `HeroCoin`, `GlassCard`, `PrimaryButton`, `SegmentedTabs`, `TextField`), `haptics.tap`.
- Produces: no new exports.

Details:
- `_layout.tsx`: Stack `contentStyle` background stays `colors.background`; per-screen options — `verify`: `animation: 'slide_from_right'`; `home`, `sign-in`: `animation: 'fade'`. On web any fallback is acceptable.
- `index.tsx`: `GlowBackground` + `HeroCoin size={96} pulse` + "UPI **Tracker**" (accent on "Tracker") + "Opening your account…" while loading; redirect logic unchanged.
- `sign-in.tsx`: replace the wallet logo with `HeroCoin showChips` (max height 150); headline renders "Track every rupee" as nested `Text` with "rupee" in `accentText`, bold 28–30 px — accessible text still exactly "Track every rupee" with role header; `SegmentedTabs` with icons `['phone-portrait-outline','mail-outline']`; trust badge pill (`GlassCard radiusSize="pill"`, shield icon) above the Terms line; parts wrapped in `Rise` with indices 0..n. Call `haptics.tap()` right after a successful send, before `router.push`. No change to handlers, validation calls or navigation params.

- [ ] **Step 1: Implement the three files.**
- [ ] **Step 2: Verify automated gates** — `npm test` only stubbed failures; `npx tsc --noEmit` clean; web export succeeds.
- [ ] **Step 3: Verify in the preview** (dev server `expo-web` on port 8081 is already running — do not start or stop it): at 375×812 and 360×640, sign-in shows glow, coin, chips, accent headline, pill tabs; switching tabs slides the indicator; focusing the field glows; with the field focused at 360×640 the field and "Get OTP" remain reachable by scrolling (Review Focus 5); using the Email tab, "Get OTP" goes to the code screen with a slide. Report what was observed.
- [ ] **Step 4: Commit** — `feat: warm glass launch and sign-in screens`

---

### Task 6: Enter-code and home screens

**Files:**
- Modify: `app/verify.tsx`, `app/home.tsx`
- Create: `src/components/SuccessTick.tsx`
- Test: `app/__tests__/verify.test.tsx`

**Interfaces:**
- Consumes: Tasks 1–4 (`GlowBackground`, `Rise`, `GlassCard`, `PrimaryButton`, `OtpInput` with `shakeKey`, `haptics`, `motion.successPause`).
- Produces: `SuccessTick({ visible: boolean }): JSX.Element` — green (`success`) circle-check that pops in; renders nothing when not visible; announced as "Signed in" (`accessibilityLabel`) when visible.

Details:
- `verify.tsx` presentation: round 44 px glass back button with arrow + existing back label text; headline "Enter the code" with "code" in `accentText` (accessible text unchanged, role header); countdown as a glass pill with clock icon (text unchanged); Resend keeps its role/label; Verify uses the gradient `PrimaryButton`; `Rise` entrance.
- `verify.tsx` behaviour change (the only one allowed): on `result.ok` — keep `busy.current = true`, set a `succeeded` state that shows `SuccessTick`, call `haptics.success()`, then after `motion.successPause` (300 ms) run the existing `dismissAll` + `replace('/home')`. The `finally` must not reset `busy` on the success path. Back during the pause is ignored. On a wrong/expired code: increment `shakeKey` and call `haptics.error()`. Clear the timer on unmount.
- `home.tsx`: `GlowBackground variant="mirrored"`; "Welcome in", headline "Your money, in focus" ("in focus" accent); `GlassCard` with an accent-gradient avatar showing the first character of the formatted target (digit for phone, letter for email), muted "Signed in as" label above the target — the full string "Signed in as {formatTarget(...)}" must remain available as the card's accessibility label; "Coming next" card per Global Constraints (no numbers); Log out as `PrimaryButton variant="glass" icon="log-out-outline" title="Log out"`; logout logic unchanged.

- [ ] **Step 1: Write the failing test**

```tsx
// app/__tests__/verify.test.tsx — use expo-router's testing helpers (renderRouter) or mock useRouter/useLocalSearchParams;
// provide useSession via SessionProvider with a fake auth whose verifyOtp resolves { ok: true } after the code '123456';
// use fake timers.
// 'success shows the tick, then goes home once' (Review Focus 2):
//    type '123456', press Verify → getByLabelText('Signed in') visible; press Verify again and press 'Change email' →
//    signIn called exactly once; advance 300 ms → replace('/home') called exactly once (or pathname '/home').
// 'wrong code shakes and keeps the user on the screen':
//    verifyOtp resolves { ok: false, reason: 'wrong_code' } → getByText("That code doesn't match. Try again."); no navigation.
```

- [ ] **Step 2: Run to verify it fails** — `npx jest app/__tests__/verify.test.tsx` → FAIL (no tick / immediate navigation).
- [ ] **Step 3: Implement `SuccessTick`, `verify.tsx`, `home.tsx`.**
- [ ] **Step 4: Verify** — test PASSES; `npm test` only stubbed failures; `npx tsc --noEmit` clean; web export succeeds.
- [ ] **Step 5: Verify in the preview** (Email tab, dev OTP from the browser console): code boxes glow and pop; a wrong code shakes with red borders; the right code shows the tick then fades to home; home shows both cards; Log out fades back to sign-in; reload stays signed in. Report what was observed.
- [ ] **Step 6: Commit** — `feat: warm glass code and home screens with success tick`

---

### Task 7: Learning docs

**Files:**
- Modify: `LEARNING_HANDBOOK.md`, `AI_GLOSSARY.md`, `ARCHITECTURE_DECISIONS.md`, `SYSTEM_ARCHITECTURE.md`, `BUILD_LOG.md`, `CONCEPT_CHECKPOINTS.md`, `README.md` (new packages only)

**Interfaces:** Consumes everything above; reads the actual code before describing it.

- [ ] **Step 1: Write the docs**
  - Handbook: 15-point entries for **Reanimated** (UI thread vs JavaScript thread, shared values, `useAnimatedStyle`, entering animations, springs, reduced motion) and **SVG drawing in React Native** (radial gradients for the glow, the coin); a short note on design tokens being remapped in place. Status marks: ✅ implemented, ⚠️ not yet verified on a phone for haptics and animation smoothness.
  - ADR-007 Reanimated over built-in `Animated` and Lottie (all three were discussed; owner chose Reanimated). ADR-008 warm dark palette (dark-warm vs light-fresh were shown side by side; owner chose dark) — supersedes ADR-005's colours only; glass without real blur and the trust-badge wording as recorded calls.
  - Glossary: UI thread, JavaScript thread, shared value, spring animation, entering animation, haptics, glassmorphism, radial gradient, contrast ratio (if missing), reduced motion.
  - SYSTEM_ARCHITECTURE: add the theme/motion/haptics layer and the new components.
  - BUILD_LOG: dated 2026-12-10 entry — what was built per task, review findings, test counts, still-unverified items (on-phone smoothness, haptics, Expo Go).
  - CONCEPT_CHECKPOINTS: Reanimated and SVG sections (3 beginner, 2 intermediate, 1 exercise, 1 scenario each), no solutions.
- [ ] **Step 2: Verify** — every code excerpt matches the real files; `npm test` unchanged.
- [ ] **Step 3: Commit** — `docs: learning docs for the warm glass UI`
