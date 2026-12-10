import { useReducedMotion } from 'react-native-reanimated';

/** Durations (ms) and distances (px) shared by every animation. */
export const motion = {
  stagger: 60,
  rise: 12,
  enter: 360,
  quick: 150,
  shake: 300,
  successPause: 300,
};

/** Spring used for presses and the tab indicator. */
export const spring = { damping: 18, stiffness: 220, mass: 1 };

/** True when the system "reduce motion" setting is on. */
export function useReduceMotion(): boolean {
  return useReducedMotion();
}
