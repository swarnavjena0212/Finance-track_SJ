// Reanimated 4 / Worklets have no native runtime under Jest, so use their JS mocks.
// The native initializer is stubbed because Reanimated's JS test module rejects
// setCSSEventHandler, which that initializer calls on import.
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated/src/initializers.native', () => ({
  initializeReanimatedModule: () => {},
}));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
