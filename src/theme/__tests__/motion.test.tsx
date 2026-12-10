import { render, screen } from '@testing-library/react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { motion, spring, useReduceMotion } from '../motion';

function Probe() {
  const opacity = useSharedValue(0.5);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const reduce = useReduceMotion();
  return (
    <Animated.View testID="probe" style={style} accessibilityLabel={reduce ? 'reduced' : 'full'} />
  );
}

test('renders an Animated.View under Jest', async () => {
  await render(<Probe />);
  expect(screen.getByTestId('probe')).toBeTruthy();
});

test('exposes the motion constants', () => {
  expect(motion).toEqual({ stagger: 60, rise: 12, enter: 360, quick: 150, shake: 300, successPause: 300 });
  expect(spring.damping).toBeGreaterThan(0);
});
