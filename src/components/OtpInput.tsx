import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { motion, useReduceMotion } from '../theme/motion';
import { colors, fonts, radius, spacing, touchTarget } from '../theme/tokens';
import { ErrorLine } from './ErrorLine';

type Props = {
  value: string;
  onChange: (digits: string) => void;
  length?: number;
  error?: string | null;
  /** Change this number to shake the row (e.g. after a wrong code). */
  shakeKey?: number;
};

const ACTIVE_SCALE = 1.06;
const POP_SCALE = 1.08;
const SHAKE_STEPS = [-8, 8, -6, 6, 0];

type BoxProps = { char: string; active: boolean; error: boolean; reduce: boolean };

function DigitBox({ char, active, error, reduce }: BoxProps) {
  const pop = useSharedValue(1);
  const previous = useRef(char);

  // Pop 1.0 -> 1.08 -> 1.0 when a box goes from empty to filled.
  useEffect(() => {
    const newlyFilled = char !== '' && previous.current === '';
    previous.current = char;
    if (!newlyFilled || reduce) return;
    pop.value = withSequence(
      withTiming(POP_SCALE, { duration: motion.quick / 2 }),
      withTiming(1, { duration: motion.quick / 2 }),
    );
  }, [char, pop, reduce]);

  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value * (active ? ACTIVE_SCALE : 1) }],
  }));

  return (
    <View style={styles.cell}>
      {/* Android ignores shadow*, so the glow is a halo view behind the box. */}
      {active && !error ? <View testID="otp-halo" pointerEvents="none" style={styles.halo} /> : null}
      <Animated.View
        style={[
          styles.box,
          active ? styles.boxActive : null,
          char ? styles.boxFilled : null,
          error ? styles.boxError : null,
          boxStyle,
        ]}
      >
        <Text style={styles.digit}>{char}</Text>
      </Animated.View>
    </View>
  );
}

/**
 * One real TextInput (invisible, stretched over the boxes) so typing, backspace,
 * paste and Android SMS autofill all behave like a normal field. The boxes only draw it.
 */
export function OtpInput({ value, onChange, length = 6, error, shakeKey }: Props) {
  const reduce = useReduceMotion();
  const [focused, setFocused] = useState(false);
  const shake = useSharedValue(0);
  const lastShakeKey = useRef(shakeKey);
  const cursor = Math.min(value.length, length - 1);

  // Shake only when shakeKey changes (not on first render); reduced motion keeps just the red borders.
  useEffect(() => {
    if (shakeKey === lastShakeKey.current) return;
    lastShakeKey.current = shakeKey;
    if (reduce) return;
    const step = motion.shake / SHAKE_STEPS.length;
    shake.value = withSequence(...SHAKE_STEPS.map((x) => withTiming(x, { duration: step })));
  }, [shakeKey, reduce, shake]);

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const handleChange = (text: string) => {
    // Pasted codes may contain spaces or dashes ("482 913"); keep digits only.
    const digits = text.replace(/\D/g, '');
    // A full code pasted into filled boxes lands next to the old digits: keep the newest.
    // A single extra keypress on full boxes is ignored instead (keeps the first digits).
    const pastedFullCode = digits.length - value.length >= length;
    onChange(pastedFullCode ? digits.slice(-length) : digits.slice(0, length));
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.row, rowStyle]}>
        {Array.from({ length }, (_, i) => (
          <DigitBox
            key={i}
            char={value[i] ?? ''}
            active={focused && i === cursor}
            error={!!error}
            reduce={reduce}
          />
        ))}
        <TextInput
          style={styles.hiddenInput}
          value={value}
          onChangeText={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // No maxLength: a paste into full boxes must reach handleChange, which trims to `length`.
          keyboardType="number-pad"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          caretHidden
          autoFocus
          accessibilityLabel={`${length}-digit code`}
        />
      </Animated.View>
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  cell: { flex: 1, maxWidth: 48 },
  box: {
    height: touchTarget + 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    borderRadius: 14,
  },
  boxFilled: { backgroundColor: colors.glassStrong },
  boxActive: { borderColor: colors.accent },
  boxError: { borderColor: colors.error },
  halo: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: 'rgba(249,115,22,0.12)',
  },
  digit: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
  },
});
