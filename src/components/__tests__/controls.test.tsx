import { fireEvent, render, screen } from '@testing-library/react-native';

import { StyleSheet } from 'react-native';
import { withSpring } from 'react-native-reanimated';

import { useReduceMotion } from '../../theme/motion';
import { PrimaryButton } from '../PrimaryButton';
import { SegmentedTabs } from '../SegmentedTabs';
import { TextField } from '../TextField';

// Documented override (see jest.setup.js): wrap our hook in a jest.fn that defaults to the real one.
jest.mock('../../theme/motion', () => {
  const actual = jest.requireActual('../../theme/motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated/mock');
  const { useRef } = jest.requireActual<typeof import('react')>('react');
  // The stock mock recreates shared values every render; keep them stable so effects can be observed.
  const useSharedValue = <Value,>(init: Value) => {
    const ref = useRef<{ value: Value } | null>(null);
    if (!ref.current) ref.current = { value: init };
    return ref.current;
  };
  return { ...actual, useSharedValue, withSpring: jest.fn(actual.withSpring) };
});

const mockedHook = useReduceMotion as jest.Mock;

beforeEach(() => {
  mockedHook.mockReset();
  mockedHook.mockReturnValue(false);
  (withSpring as jest.Mock).mockClear();
});

test('PrimaryButton keeps its accessible name and busy state', async () => {
  await render(<PrimaryButton title="Get OTP" onPress={jest.fn()} loading />);
  const button = screen.getByRole('button', { name: 'Get OTP' });
  expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true });
});

test('PrimaryButton calls onPress once per tap', async () => {
  const onPress = jest.fn();
  await render(<PrimaryButton title="Get OTP" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Get OTP' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('PrimaryButton glass variant shows its icon before the title', async () => {
  await render(<PrimaryButton title="Log out" onPress={jest.fn()} variant="glass" icon="log-out-outline" />);
  expect(screen.getByRole('button', { name: 'Log out' })).toBeOnTheScreen();
  expect(screen.getByTestId('button-icon')).toBeOnTheScreen();
});

test('PrimaryButton gradient variant shows the arrow, loading swaps it for a spinner', async () => {
  const { rerender } = await render(<PrimaryButton title="Get OTP" onPress={jest.fn()} />);
  expect(screen.getByTestId('button-arrow')).toBeOnTheScreen();
  await rerender(<PrimaryButton title="Get OTP" onPress={jest.fn()} loading />);
  expect(screen.queryByTestId('button-arrow')).toBeNull();
  expect(screen.getByText('Get OTP')).toBeOnTheScreen();
});

test('SegmentedTabs reports the selected tab', async () => {
  await render(<SegmentedTabs options={['Phone', 'Email']} selected={1} onChange={jest.fn()} />);
  expect(screen.getByRole('tab', { name: 'Email' }).props.accessibilityState.selected).toBe(true);
  expect(screen.getByRole('tab', { name: 'Phone' }).props.accessibilityState.selected).toBe(false);
});

test('SegmentedTabs still reports selection with reduce motion on', async () => {
  mockedHook.mockReturnValue(true);
  await render(<SegmentedTabs options={['Phone', 'Email']} selected={1} onChange={jest.fn()} />);
  expect(screen.getByRole('tab', { name: 'Email' }).props.accessibilityState.selected).toBe(true);
});

test('SegmentedTabs renders an icon per tab when given icons', async () => {
  await render(
    <SegmentedTabs
      options={['Phone', 'Email']}
      selected={0}
      onChange={jest.fn()}
      icons={['call-outline', 'mail-outline']}
    />,
  );
  expect(screen.getAllByTestId('tab-icon')).toHaveLength(2);
});

test('SegmentedTabs calls onChange with the tapped index', async () => {
  const onChange = jest.fn();
  await render(<SegmentedTabs options={['Phone', 'Email']} selected={0} onChange={onChange} />);
  await fireEvent.press(screen.getByRole('tab', { name: 'Email' }));
  expect(onChange).toHaveBeenCalledWith(1);
});

test('TextField shows its error with reduce motion on', async () => {
  mockedHook.mockReturnValue(true);
  const message = 'Enter a full email, like name@gmail.com';
  await render(
    <TextField
      label="Email address"
      value=""
      onChangeText={jest.fn()}
      error={message}
      keyboardType="email-address"
      autoComplete="email"
      textContentType="emailAddress"
    />,
  );
  expect(screen.getByText(message)).toBeOnTheScreen();
});

const translateX = (id: string) => {
  const style = StyleSheet.flatten(screen.getByTestId(id).props.style);
  return style.transform[0].translateX;
};
const layout = (width: number) => ({ nativeEvent: { layout: { width, height: 56, x: 0, y: 0 } } });

test('SegmentedTabs snaps the indicator on first layout, then springs on later changes', async () => {
  const { rerender } = await render(
    <SegmentedTabs options={['Phone', 'Email']} selected={1} onChange={jest.fn()} />,
  );
  await fireEvent(screen.getByTestId('tab-track'), 'layout', layout(208));
  await rerender(<SegmentedTabs options={['Phone', 'Email']} selected={1} onChange={jest.fn()} />);
  // (208 - 4*2 - 4) / 2 = 98 per segment; tab 1 starts at 98 + 4.
  expect(translateX('tab-indicator')).toBe(102);
  expect(withSpring).not.toHaveBeenCalled();

  await rerender(<SegmentedTabs options={['Phone', 'Email']} selected={0} onChange={jest.fn()} />);
  expect(withSpring).toHaveBeenCalledTimes(1);
});

test('TextField draws a focus halo and hides it when there is an error', async () => {
  mockedHook.mockReturnValue(true);
  const props = {
    label: 'Email address',
    value: '',
    onChangeText: jest.fn(),
    keyboardType: 'email-address' as const,
    autoComplete: 'email' as const,
    textContentType: 'emailAddress' as const,
  };
  const { rerender } = await render(<TextField {...props} />);
  const halo = () => StyleSheet.flatten(screen.getByTestId('focus-halo').props.style);
  expect(halo().opacity).toBe(0);
  await fireEvent(screen.getByLabelText('Email address'), 'focus');
  // Animated styles are evaluated per render in the mock, so re-render to read the settled value.
  await rerender(<TextField {...props} />);
  expect(halo().opacity).toBe(1);

  await rerender(<TextField {...props} error="Enter a full email, like name@gmail.com" />);
  expect(screen.queryByTestId('focus-halo')).toBeNull();
});
