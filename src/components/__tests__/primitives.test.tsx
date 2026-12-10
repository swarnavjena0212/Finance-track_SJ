import { render, screen } from '@testing-library/react-native';
import { Platform, StyleSheet, Text } from 'react-native';

import { useReduceMotion } from '../../theme/motion';
import { GlassCard } from '../GlassCard';
import { GlowBackground } from '../GlowBackground';
import { HeroCoin, heroFootprint } from '../HeroCoin';
import { Rise, riseEntering } from '../Rise';
import { motion } from '../../theme/motion';

// Documented override (see jest.setup.js): wrap our hook in a jest.fn that defaults to the real one.
jest.mock('../../theme/motion', () => {
  const actual = jest.requireActual('../../theme/motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

// Reanimated's Jest mock builders are no-ops, so record the entering chain Rise actually builds.
const mockCalls: Record<string, unknown[]> = {};
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated/mock');
  const record = (name: string) => (builder: object) => (...args: unknown[]) => {
    mockCalls[name] = args;
    return builder;
  };
  const builder: Record<string, unknown> = { __recorded: true };
  for (const name of ['duration', 'delay', 'easing', 'withInitialValues']) {
    builder[name] = record(name)(builder);
  }
  return { ...actual, FadeInDown: builder };
});

type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] | null };

/** Every rendered host node (depth-first) matching the predicate. */
function findAll(predicate: (n: Node) => boolean): Node[] {
  const out: Node[] = [];
  const walk = (n: Node | string | null) => {
    if (!n || typeof n === 'string') return;
    if (predicate(n)) out.push(n);
    n.children?.forEach(walk);
  };
  const tree = screen.toJSON() as Node | Node[] | null;
  (Array.isArray(tree) ? tree : [tree]).forEach(walk);
  return out;
}
const withEntering = () => findAll((n) => n.props.entering !== undefined);

const mockedHook = useReduceMotion as jest.Mock;

test('GlowBackground renders and ignores touches', async () => {
  await render(<GlowBackground />);
  expect(screen.getByTestId('glow-background', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
});

test('GlowBackground mirrored variant renders', async () => {
  await render(<GlowBackground variant="mirrored" />);
  expect(screen.getByTestId('glow-background', { includeHiddenElements: true }).props.pointerEvents).toBe('none');
});

test('GlassCard renders children', async () => {
  await render(
    <GlassCard>
      <Text>inside</Text>
    </GlassCard>,
  );
  expect(screen.getByText('inside')).toBeTruthy();
});

test('riseEntering staggers by index and starts motion.rise px down', () => {
  expect(riseEntering(0)).toEqual({ delay: 0, offset: motion.rise });
  expect(riseEntering(3)).toEqual({ delay: 3 * motion.stagger, offset: motion.rise });
});

test('Rise renders children immediately, with no entering animation, when reduce motion is on', async () => {
  mockedHook.mockReturnValue(true);
  await render(
    <Rise index={3}>
      <Text>hello</Text>
    </Rise>,
  );
  expect(screen.getByText('hello')).toBeVisible();
  expect(withEntering()).toHaveLength(0);
});

test('Rise renders plain children on web, with no entering animation', async () => {
  mockedHook.mockReturnValue(false);
  const original = Platform.OS;
  Platform.OS = 'web';
  try {
    await render(
      <Rise index={2}>
        <Text>hello</Text>
      </Rise>,
    );
    expect(screen.getByText('hello')).toBeVisible();
    expect(withEntering()).toHaveLength(0);
  } finally {
    Platform.OS = original;
  }
});

test('Rise wraps children in an entering animation when motion is on', async () => {
  mockedHook.mockReturnValue(false);
  await render(
    <Rise index={1}>
      <Text>hello</Text>
    </Rise>,
  );
  expect(screen.getByText('hello')).toBeTruthy();
  expect(withEntering().length).toBeGreaterThan(0);
});

test('Rise builds its entering config from the index: delay, duration and initial rise offset', async () => {
  mockedHook.mockReturnValue(false);
  Object.keys(mockCalls).forEach((k) => delete mockCalls[k]);
  await render(
    <Rise index={3}>
      <Text>hello</Text>
    </Rise>,
  );
  expect(mockCalls.delay).toEqual([3 * motion.stagger]);
  expect(mockCalls.duration).toEqual([motion.enter]);
  expect(mockCalls.withInitialValues).toEqual([{ transform: [{ translateY: motion.rise }] }]);
});

test('two HeroCoins use different gradient ids', async () => {
  await render(
    <>
      <HeroCoin />
      <HeroCoin />
    </>,
  );
  const ids = findAll((n) => n.type === 'RNSVGRadialGradient').map((g) => g.props.name ?? g.props.id);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  ids.forEach((id) => expect(id).toMatch(/^[a-zA-Z0-9_-]+$/));
});

test('HeroCoin hides its chips from screen readers', async () => {
  await render(<HeroCoin showChips />);
  expect(screen.queryByText('Food ₹240')).toBeNull();
  expect(screen.getByText('Food ₹240', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('Bills ₹999', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('Travel ₹120', { includeHiddenElements: true })).toBeTruthy();
});

test('HeroCoin renders with pulse under reduced motion', async () => {
  mockedHook.mockReturnValue(true);
  await render(<HeroCoin pulse />);
  expect(screen.getByTestId('hero-coin', { includeHiddenElements: true })).toBeTruthy();
});

test.each([120, 96])('rendered hero chips stay outside the coin centre at size %i', async (size) => {
  await render(<HeroCoin size={size} showChips />);
  const centre = size / 2;
  const inner = size * 0.3;
  const labels = ['Food ₹240', 'Bills ₹999', 'Travel ₹120'];
  for (const label of labels) {
    const chip = screen.getByText(label, { includeHiddenElements: true }).parent as unknown as Node;
    const style = StyleSheet.flatten(chip.props.style as object) as Record<string, number>;
    const left = style.left ?? size - style.right - style.width;
    const top = style.top ?? size - style.bottom - style.height;
    const dx = Math.max(left - centre, 0, centre - (left + style.width));
    const dy = Math.max(top - centre, 0, centre - (top + style.height));
    expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(inner);
  }
});

test('hero footprint contains the coin and every chip', () => {
  const size = 120;
  const { width, coinLeft } = heroFootprint(size, true);
  expect(coinLeft).toBeGreaterThan(0);
  expect(width).toBeGreaterThanOrEqual(coinLeft + size);
  expect(heroFootprint(size, false)).toEqual({ width: size, coinLeft: 0 });
});
