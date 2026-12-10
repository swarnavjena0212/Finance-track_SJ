import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useReduceMotion } from '../../theme/motion';
import { GlassCard } from '../GlassCard';
import { GlowBackground } from '../GlowBackground';
import { HeroCoin } from '../HeroCoin';
import { Rise } from '../Rise';

// Documented override (see jest.setup.js): wrap our hook in a jest.fn that defaults to the real one.
jest.mock('../../theme/motion', () => {
  const actual = jest.requireActual('../../theme/motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

// expo-asset is not installed, so the real icon set cannot load under Jest; render a plain stub.
jest.mock('@expo/vector-icons', () => {
  const { Text } = require('react-native');
  const Ionicons = ({ name }: { name: string }) => <Text>{name}</Text>;
  Ionicons.glyphMap = {};
  return { Ionicons };
});

const mockedHook = useReduceMotion as jest.Mock;

test('GlowBackground renders and ignores touches', async () => {
  await render(<GlowBackground />);
  expect(screen.getByTestId('glow-background').props.pointerEvents).toBe('none');
});

test('GlowBackground mirrored variant renders', async () => {
  await render(<GlowBackground variant="mirrored" />);
  expect(screen.getByTestId('glow-background').props.pointerEvents).toBe('none');
});

test('GlassCard renders children', async () => {
  await render(
    <GlassCard>
      <Text>inside</Text>
    </GlassCard>,
  );
  expect(screen.getByText('inside')).toBeTruthy();
});

test('Rise renders children immediately when reduce motion is on', async () => {
  mockedHook.mockReturnValue(true);
  await render(
    <Rise index={3}>
      <Text>hello</Text>
    </Rise>,
  );
  expect(screen.getByText('hello')).toBeVisible();
});

test('Rise renders children when motion is on', async () => {
  mockedHook.mockReturnValue(false);
  await render(
    <Rise index={1}>
      <Text>hello</Text>
    </Rise>,
  );
  expect(screen.getByText('hello')).toBeTruthy();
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
