import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion, useReduceMotion } from '../theme/motion';

import { colors, fonts, radius, spacing, touchTarget } from '../theme/tokens';
import { ErrorLine } from './ErrorLine';

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur?: () => void;
  error?: string | null;
  prefix?: string;
  keyboardType: TextInputProps['keyboardType'];
  autoComplete: TextInputProps['autoComplete'];
  textContentType: TextInputProps['textContentType'];
};

export function TextField({
  label,
  value,
  onChangeText,
  onBlur,
  error,
  prefix,
  keyboardType,
  autoComplete,
  textContentType,
}: Props) {
  const reduce = useReduceMotion();
  const [focused, setFocused] = useState(false);
  const focus = useSharedValue(0);

  useEffect(() => {
    const next = focused ? 1 : 0;
    focus.value = reduce ? next : withTiming(next, { duration: motion.quick });
  }, [focus, focused, reduce]);

  // Error wins over focus: its border is a static style, applied after the animated one.
  const focusStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(focus.value, [0, 1], [colors.glassBorder, colors.accent]),
    shadowOpacity: focus.value * 0.35,
  }));

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Animated.View style={[styles.field, error ? styles.fieldError : focusStyle]}>
        {prefix ? (
          <View style={styles.prefix}>
            <Text style={styles.prefixText}>{prefix}</Text>
          </View>
        ) : null}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          textContentType={textContentType}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={label}
          placeholderTextColor={colors.muted}
          selectionColor={colors.text}
          onFocus={() => setFocused(true)}
        />
      </Animated.View>
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  label: { color: colors.text, fontFamily: fonts.medium, fontSize: 14 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTarget,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: radius.card,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 12,
    shadowOpacity: 0,
  },
  fieldError: { borderColor: colors.error, shadowOpacity: 0 },
  prefix: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRightWidth: 1,
    borderRightColor: colors.glassBorder,
  },
  prefixText: { color: colors.text, fontFamily: fonts.regular, fontSize: 16, fontVariant: ['tabular-nums'] },
  input: {
    flex: 1,
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
});
