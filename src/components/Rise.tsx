import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';

import { motion, useReduceMotion } from '../theme/motion';

type Props = { index: number; children: ReactNode };

/** Entrance timing for the item at `index`: delayed by the stagger, starting `rise` px down. */
export function riseEntering(index: number) {
  return { delay: index * motion.stagger, offset: motion.rise };
}

/**
 * Staggered entrance: fade in while rising `motion.rise` px. Plain children under reduced motion
 * and on web: Reanimated's web layout-animation path leaves the wrappers absolutely positioned
 * and hidden (its snapshot styles are never released), which stacks and blanks the screen.
 */
export function Rise({ index, children }: Props) {
  const reduce = useReduceMotion();
  const { delay, offset } = riseEntering(index);
  if (reduce || Platform.OS === 'web') return <>{children}</>;
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.enter)
        .delay(delay)
        .easing(Easing.out(Easing.cubic))
        .withInitialValues({ transform: [{ translateY: offset }] })}
    >
      {children}
    </Animated.View>
  );
}
