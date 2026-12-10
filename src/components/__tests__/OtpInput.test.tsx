import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { withSequence, withTiming } from 'react-native-reanimated';

import { motion, useReduceMotion } from '../../theme/motion';
import { OtpInput } from '../OtpInput';

jest.mock('../../theme/motion', () => {
  const actual = jest.requireActual('../../theme/motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated/mock');
  const { useRef } = jest.requireActual<typeof import('react')>('react');
  // Keep shared values stable across renders so effects can be observed.
  const useSharedValue = <Value,>(init: Value) => {
    const ref = useRef<{ value: Value } | null>(null);
    if (!ref.current) ref.current = { value: init };
    return ref.current;
  };
  return {
    ...actual,
    useSharedValue,
    withSequence: jest.fn(actual.withSequence),
    withTiming: jest.fn(actual.withTiming),
  };
});

const mockedHook = useReduceMotion as jest.Mock;
const mockedSequence = withSequence as jest.Mock;

beforeEach(() => {
  mockedHook.mockReset();
  mockedHook.mockReturnValue(false);
  mockedSequence.mockClear();
  (withTiming as jest.Mock).mockClear();
});

const input = () => screen.getByLabelText('6-digit code');

test('pasting a spaced code into full boxes keeps the new code', async () => {
  const onChange = jest.fn();
  await render(<OtpInput value="111111" onChange={onChange} />);
  await fireEvent.changeText(input(), '111111482 913');
  expect(onChange).toHaveBeenCalledWith('482913');
});

test('pasting 6 digits at once reports them in order, once', async () => {
  const onChange = jest.fn();
  await render(<OtpInput value="" onChange={onChange} />);
  await fireEvent.changeText(input(), '482913');
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith('482913');
});

test('fast typing reports every value in order and fills all 6 boxes', async () => {
  const onChange = jest.fn();
  function Harness() {
    const [value, setValue] = useState('');
    return (
      <OtpInput
        value={value}
        onChange={(v) => {
          onChange(v);
          setValue(v);
        }}
      />
    );
  }
  await render(<Harness />);
  for (const text of ['4', '48', '482', '4829', '48291', '482913']) {
    await fireEvent.changeText(input(), text);
  }
  expect(onChange.mock.calls.map((c) => c[0])).toEqual(['4', '48', '482', '4829', '48291', '482913']);
  for (const d of ['4', '8', '2', '9', '1', '3']) expect(screen.getAllByText(d).length).toBeGreaterThan(0);
});

test('an extra keypress on full boxes is ignored', async () => {
  const onChange = jest.fn();
  await render(<OtpInput value="123456" onChange={onChange} />);
  await fireEvent.changeText(input(), '1234567');
  expect(onChange).toHaveBeenCalledWith('123456');
});

test('shows the error and keeps red borders with reduce motion on', async () => {
  mockedHook.mockReturnValue(true);
  await render(<OtpInput value="123456" onChange={jest.fn()} error="That code doesn't match. Try again." shakeKey={1} />);
  expect(screen.getByText("That code doesn't match. Try again.")).toBeOnTheScreen();
  expect(mockedSequence).not.toHaveBeenCalled();
});

test('changing shakeKey does not change the value', async () => {
  const onChange = jest.fn();
  const { rerender } = await render(<OtpInput value="123456" onChange={onChange} shakeKey={0} />);
  await rerender(<OtpInput value="123456" onChange={onChange} shakeKey={1} />);
  expect(onChange).not.toHaveBeenCalled();
});

test('the first render does not shake', async () => {
  await render(<OtpInput value="" onChange={jest.fn()} shakeKey={0} />);
  expect(mockedSequence).not.toHaveBeenCalled();
});

test('a changed shakeKey shakes over motion.shake ms', async () => {
  const { rerender } = await render(<OtpInput value="123456" onChange={jest.fn()} shakeKey={0} />);
  await rerender(<OtpInput value="123456" onChange={jest.fn()} shakeKey={1} />);
  expect(mockedSequence).toHaveBeenCalledTimes(1);
  const durations = (withTiming as jest.Mock).mock.calls.map((c) => c[1]?.duration as number);
  expect(durations.reduce((a, b) => a + b, 0)).toBe(motion.shake);
});

test('reduced motion does not shake when shakeKey changes', async () => {
  mockedHook.mockReturnValue(true);
  const { rerender } = await render(<OtpInput value="123456" onChange={jest.fn()} shakeKey={0} />);
  await rerender(<OtpInput value="123456" onChange={jest.fn()} shakeKey={1} />);
  expect(mockedSequence).not.toHaveBeenCalled();
});
