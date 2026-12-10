# UPI Expense Tracker

A mobile app (React Native + Expo + TypeScript) that will one day show all your UPI spending in one clear picture. It is also a learning project: the owner is learning software engineering by building it, so the docs next to the code are as important as the code.

## Where the project is today (Phase 1: sign-in)

You can sign in with a **mobile number or an email address**. There is no password. The app sends a 6-digit code (an OTP) and you type it in. After that you land on a placeholder home screen that shows who you are and has a Log out button. The session survives closing and reopening the app.

Important: the codes are **fake**. No SMS or email is really sent. The code is printed in the terminal where you ran the app (see "Finding the dev OTP" below). Real delivery is a later phase.

There is no AI/LLM feature in the app yet.

## Install

You need Node.js and npm. In this folder:

```bash
npm install
```

## Packages added for the warm glass UI (2026-12-10)

Installed with `npx expo install` so the versions match Expo SDK 58. They are already in `package.json`; `npm install` fetches them.

| Package | Used for |
|---|---|
| `react-native-reanimated` and `react-native-worklets` | animation on the UI thread (ADR-007); worklets is Reanimated's required companion |
| `react-native-svg` | the glow background and the rupee coin |
| `expo-linear-gradient` | the gradient button and the avatar |
| `expo-haptics` | vibration on a few key moments (does nothing on web) |
| `@expo-google-fonts/inter`, `@expo-google-fonts/plus-jakarta-sans` | the fonts (replace IBM Plex Sans) |
| `expo-asset` | a missing companion of `@expo/vector-icons`; icons failed under Jest without it |

## Run

```bash
npx expo start
```

Then open **Expo Go** on an Android phone and scan the QR code (phone and computer on the same Wi-Fi).

Browser preview (handy for quick looks, not the real target):

```bash
npx expo start --web
```

The web preview stores the session in the browser's `localStorage`, which is **not encrypted**. On the phone the session is stored in encrypted storage. See ADR-004 in `ARCHITECTURE_DECISIONS.md`.

## Finding the dev OTP

Because sending is fake, the code appears in the terminal that runs `npx expo start`, on a line like:

```
[DEV] OTP for +91 98765 43210: 482913
```

Type those 6 digits on the code screen. A code expires after 5 minutes. You can ask for a new one after 30 seconds, at most 3 times in 15 minutes.

## Test

```bash
npm test            # unit tests (Jest): 15 suites, 117 tests at the end of Phase 2, one failing by design while `isValidIndianMobile` is a stub
npx tsc --noEmit    # type check, should print nothing
```

## Project structure

```
app/                 Screens. The file name is the URL (Expo Router).
  _layout.tsx        Root: loads fonts, wraps everything in SessionProvider, defines the stack
  index.tsx          Decides: signed in -> /home, otherwise -> /sign-in
  sign-in.tsx        Phone/Email switch + "Get OTP"
  verify.tsx         6-box code screen, resend countdown
  home.tsx           Placeholder home with Log out
src/
  auth/              Rules and state, no screens
    validation.ts    Phone/email cleaning and checking
    otpRules.ts      Code lifetime, resend cooldown, 3-per-15-min limit
    SessionContext.tsx  SessionProvider + useSession (who is signed in)
  services/
    auth.ts          Fake auth: sendOtp / verifyOtp (the one place to swap for a real backend)
    session.ts       Saves/loads the session (SecureStore on phone, localStorage on web)
  components/        Reusable pieces: TextField, OtpInput, PrimaryButton, SegmentedTabs, ErrorLine
  theme/tokens.ts    Colours, spacing, fonts (the design tokens)
  utils/time.ts      formatClock, formatCountdown
docs/superpowers/    Design and plan for this phase
```

## The learning docs

| File | What it is |
|---|---|
| `LEARNING_HANDBOOK.md` | One long entry per concept (15 points each) plus what Phase 1 does and does not do |
| `AI_GLOSSARY.md` | Every term introduced, in the order it appeared |
| `ARCHITECTURE_DECISIONS.md` | Why we chose what we chose (ADRs) |
| `SYSTEM_ARCHITECTURE.md` | The layers, a diagram, and the sign-in data flow |
| `BUILD_LOG.md` | What happened on 2026-12-09, bugs found, what is still unverified |
| `CONCEPT_CHECKPOINTS.md` | Questions and exercises with no answers, so you attempt them first |

Status marks used in the docs: ✅ implemented and tested, 📘 studied, 🗓️ planned. On-device behaviour that nobody has checked on a phone is marked "implemented, not yet verified on a phone".
