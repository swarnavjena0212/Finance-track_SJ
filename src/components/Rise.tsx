import type { ReactNode } from 'react';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';

import { motion, useReduceMotion } from '../theme/motion';

type Props = { index: number; children: ReactNode };

/** Staggered entrance: fade in while rising `motion.rise` px. Plain children under reduced motion. */
export function Rise({ index, children }: Props) {
  const reduce = useReduceMotion();
  if (reduce) return <>{children}</>;
  return (
    <Animated.View
      entering={FadeInDown.duration(motion.enter)
        .delay(index * motion.stagger)
        .easing(Easing.out(Easing.cubic))
        .withInitialValues({ transform: [{ translateY: motion.rise }] })}
    >
      {children}
    </Animated.View>
  );
}
