import { render, screen } from '@testing-library/react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { motion, spring, useReduceMotion } from '../motion';

// Documented override (see jest.setup.js): wrap our hook in a jest.fn that defaults to the real one.
jest.mock('../motion', () => {
  const actual = jest.requireActual('../motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

function Probe() {
  const opacity = useSharedValue(0.5);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const reduce = useReduceMotion();
  return (
    <Animated.View testID="probe" style={style} accessibilityLabel={reduce ? 'reduce' : 'full'} />
  );
}

const mockedHook = useReduceMotion as jest.Mock;

test('renders an Animated.View with the shared-value style (reduced motion off by default)', async () => {
  await render(<Probe />);
  const probe = screen.getByTestId('probe');
  expect(probe.props.accessibilityLabel).toBe('full');
  expect(probe).toHaveStyle({ opacity: 0.5 });
});

test('the useReduceMotion override flips the rendered branch both ways', async () => {
  mockedHook.mockReturnValue(true);
  await render(<Probe />);
  expect(screen.getByTestId('probe').props.accessibilityLabel).toBe('reduce');
  mockedHook.mockReturnValue(false);
  await screen.rerender(<Probe />);
  expect(screen.getByTestId('probe').props.accessibilityLabel).toBe('full');
});

test('exposes the motion constants', () => {
  expect(motion).toEqual({ stagger: 60, rise: 12, enter: 360, quick: 150, shake: 300, successPause: 300 });
  expect(spring.damping).toBeGreaterThan(0);
});
