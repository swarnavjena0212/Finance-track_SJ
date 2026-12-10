// Jest setup for Reanimated 4 under jest-expo.
// Versions this was written against: react-native-reanimated 4.7.1, react-native-worklets 0.13.0.
// If an upgrade of either breaks the suites, start here.
//
// Why the stubs exist:
// - Worklets has no native runtime under Jest, so we load its own JS mock
//   (react-native-worklets/lib/module/mock, a private path).
// - Reanimated's src/initializers.native calls setCSSEventHandler on import, and Reanimated's
//   JS test module (JSReanimated) throws "setCSSEventHandler is not available". We stub the
//   initializer (private path react-native-reanimated/src/initializers.native).
// - Reanimated itself is replaced by react-native-reanimated/mock (public entry).
//
// Tried first and failed: the public route (jest-expo preset only, then setUpTests() from
// Reanimated). Both died on import with the same setCSSEventHandler error, and without the
// worklets mock the native path failed with "schedulingFunction is not a function" and
// "Cannot find host instance" (no rAF finalizer or native host instances under Jest).
//
// REDUCED MOTION: react-native-reanimated/mock hard-codes useReducedMotion() to false.
// To test a reduced-motion branch, mock OUR wrapper instead of Reanimated:
//   jest.mock('../motion', () => ({ ...jest.requireActual('../motion'), useReduceMotion: jest.fn() }));
//   (useReduceMotion as jest.Mock).mockReturnValue(true);
// (adjust the module path to the test's location, e.g. '@/theme/motion'). See
// src/theme/__tests__/motion.test.tsx for a working example. Components must import
// useReduceMotion from src/theme/motion, never useReducedMotion from Reanimated directly.
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated/src/initializers.native', () => ({
  initializeReanimatedModule: () => {},
}));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
