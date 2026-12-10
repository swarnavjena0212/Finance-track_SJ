import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '../theme/tokens';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  radiusSize?: 'card' | 'pill';
};

/** Translucent fill with a 1 px light border (no real blur). */
export function GlassCard({ children, style, radiusSize = 'card' }: Props) {
  return (
    <View style={[styles.card, { borderRadius: radius[radiusSize] }, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
});
