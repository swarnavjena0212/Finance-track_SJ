import * as ExpoHaptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Run a haptic call on native only; never throw and never leave a rejection unhandled. */
function run(fn: () => Promise<void>): void {
  if (Platform.OS === 'web') return;
  try {
    fn().catch(() => {});
  } catch {
    // Haptics are a nicety; ignore devices without a motor.
  }
}

export const haptics = {
  tap: () => run(() => ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Light)),
  success: () =>
    run(() => ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Success)),
  error: () =>
    run(() => ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Error)),
};
