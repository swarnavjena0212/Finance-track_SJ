import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { motion, useReduceMotion } from '../theme/motion';
import { colors } from '../theme/tokens';

type Props = { visible: boolean };

const SIZE = 72;
const OVERSHOOT = 1.12;

/**
 * Green circle-check that pops in. Driven by plain shared values (no layout animation),
 * so it is safe on web; reduced motion shows it at full size with no animation.
 */
export function SuccessTick({ visible }: Props) {
  const reduce = useReduceMotion();
  const scale = useSharedValue(reduce ? 1 : 0);
  const opacity = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (!visible) {
      scale.value = 0;
      opacity.value = 0;
      return;
    }
    if (reduce) {
      scale.value = 1;
      opacity.value = 1;
      return;
    }
    opacity.value = withTiming(1, { duration: motion.quick });
    scale.value = withSequence(
      withTiming(OVERSHOOT, { duration: motion.quick }),
      withTiming(1, { duration: motion.quick / 2 }),
    );
  }, [visible, reduce, scale, opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!visible) return null;

  return (
    <Animated.View accessible accessibilityLabel="Signed in" style={[styles.wrap, style]}>
      <Ionicons name="checkmark-circle" size={SIZE} color={colors.success} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center' },
});
