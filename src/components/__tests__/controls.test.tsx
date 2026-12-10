import { fireEvent, render, screen } from '@testing-library/react-native';

import { useReduceMotion } from '../../theme/motion';
import { PrimaryButton } from '../PrimaryButton';
import { SegmentedTabs } from '../SegmentedTabs';
import { TextField } from '../TextField';

// Documented override (see jest.setup.js): wrap our hook in a jest.fn that defaults to the real one.
jest.mock('../../theme/motion', () => {
  const actual = jest.requireActual('../../theme/motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

const mockedHook = useReduceMotion as jest.Mock;

beforeEach(() => {
  mockedHook.mockReset();
  mockedHook.mockReturnValue(false);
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
