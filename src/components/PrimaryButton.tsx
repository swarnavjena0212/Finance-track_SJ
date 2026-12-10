import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring, useReduceMotion } from '../theme/motion';
import { colors, fonts, radius, spacing, touchTarget } from '../theme/tokens';

type IconName = keyof typeof Ionicons.glyphMap;

type Props = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'gradient' | 'glass';
  /** Shown before the title; glass variant only. */
  icon?: IconName;
};

const PRESSED_SCALE = 0.97;

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'gradient',
  icon,
}: Props) {
  const inactive = loading || disabled;
  const reduce = useReduceMotion();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const pressTo = (value: number) => {
    scale.value = reduce ? value : withSpring(value, spring);
  };

  const isGradient = variant === 'gradient';
  const labelColor = isGradient ? colors.onAccent : colors.text;

  const content = (
    <>
      {!isGradient && icon && !loading ? (
        <Ionicons testID="button-icon" name={icon} size={20} color={colors.text} />
      ) : null}
      <Text
        style={[
          styles.title,
          isGradient ? styles.titleGradient : styles.titleGlass,
          { color: labelColor },
        ]}
      >
        {title}
      </Text>
      {isGradient ? (
        <View style={styles.circle}>
          {loading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Ionicons testID="button-arrow" name="arrow-forward" size={20} color={colors.text} />
          )}
        </View>
      ) : loading ? (
        <ActivityIndicator color={colors.text} />
      ) : null}
    </>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      onPressIn={() => pressTo(PRESSED_SCALE)}
      onPressOut={() => pressTo(1)}
    >
      <Animated.View style={[animatedStyle, disabled ? styles.disabled : null]}>
        {isGradient ? (
          <LinearGradient
            colors={[colors.accent, colors.accentEnd]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.pill, styles.gradientPill]}
          >
            {content}
          </LinearGradient>
        ) : (
          <View style={[styles.pill, styles.glassPill]}>{content}</View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: touchTarget + 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
  },
  gradientPill: {
    justifyContent: 'space-between',
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
  },
  glassPill: {
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onAccent,
  },
  disabled: { opacity: 0.5 },
  title: { fontSize: 16 },
  titleGradient: { fontFamily: fonts.displayBold },
  titleGlass: { fontFamily: fonts.displayBold },
});
