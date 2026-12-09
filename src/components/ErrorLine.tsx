import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing } from '../theme/tokens';

/** Error text with an alert icon, announced politely by screen readers. */
export function ErrorLine({ message }: { message: string }) {
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle" size={16} color={colors.error} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  text: { flex: 1, color: colors.error, fontFamily: fonts.regular, fontSize: 13 },
});
