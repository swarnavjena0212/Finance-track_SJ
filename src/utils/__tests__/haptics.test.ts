import * as ExpoHaptics from 'expo-haptics';
import { Platform } from 'react-native';

import { haptics } from '../haptics';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));

const mocked = ExpoHaptics as jest.Mocked<typeof ExpoHaptics>;
const originalOS = Platform.OS;

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

beforeEach(() => jest.clearAllMocks());
afterAll(() => setOS(originalOS));

test('calls expo-haptics on native', () => {
  setOS('android');
  haptics.success();
  expect(mocked.notificationAsync).toHaveBeenCalledWith('success');
  haptics.error();
  expect(mocked.notificationAsync).toHaveBeenCalledWith('error');
  haptics.tap();
  expect(mocked.impactAsync).toHaveBeenCalledWith('light');
});

test('is a no-op on web', () => {
  setOS('web');
  expect(() => {
    haptics.tap();
    haptics.success();
    haptics.error();
  }).not.toThrow();
  expect(mocked.impactAsync).not.toHaveBeenCalled();
  expect(mocked.notificationAsync).not.toHaveBeenCalled();
});

test('swallows rejections', async () => {
  setOS('android');
  mocked.impactAsync.mockRejectedValueOnce(new Error('no motor'));
  expect(() => haptics.tap()).not.toThrow();
  await Promise.resolve();
});

test('swallows synchronous throws', () => {
  setOS('android');
  mocked.impactAsync.mockImplementationOnce(() => {
    throw new Error('boom');
  });
  expect(() => haptics.tap()).not.toThrow();
});
