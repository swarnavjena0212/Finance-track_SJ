import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useReduceMotion } from '../../theme/motion';
import Verify from '../../../app/verify';

const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockDismissAll = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    back: mockBack,
    canGoBack: () => true,
    canDismiss: () => true,
    dismissAll: mockDismissAll,
  }),
  useLocalSearchParams: () => ({ kind: 'email', value: 'name@gmail.com', resendAt: '0' }),
  Redirect: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
}));
const mockSignIn = jest.fn();
jest.mock('../../auth/SessionContext', () => ({ useSession: () => ({ signIn: mockSignIn }) }));
jest.mock('../../services/auth', () => ({ authService: { sendOtp: jest.fn() } }));
jest.mock('../../utils/haptics', () => ({
  haptics: { tap: jest.fn(), success: jest.fn(), error: jest.fn() },
}));
jest.mock('../../theme/motion', () => {
  const actual = jest.requireActual('../../theme/motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

const { haptics } = jest.requireMock('../../utils/haptics');

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  (useReduceMotion as jest.Mock).mockReturnValue(false);
});

afterEach(() => {
  jest.useRealTimers();
});

test('keeps the existing strings and labels', async () => {
  await render(<Verify />);
  expect(screen.getByRole('header', { name: 'Enter the code' })).toBeTruthy();
  expect(screen.getByText('Sent to name@gmail.com')).toBeTruthy();
  expect(screen.getByLabelText('6-digit code')).toBeTruthy();
  expect(screen.getByLabelText('Change email')).toBeTruthy();
  expect(screen.getByLabelText('Resend code')).toBeTruthy();
  expect(screen.getByText('Verify')).toBeTruthy();
  expect(screen.getByText('Code expires in 5 minutes')).toBeTruthy();
});

test('success shows the tick, ignores taps during the pause, then goes home once', async () => {
  mockSignIn.mockResolvedValue({ ok: true });
  await render(<Verify />);
  await fireEvent.changeText(screen.getByLabelText('6-digit code'), '123456');
  expect(screen.queryByLabelText('Signed in')).toBeNull();
  await fireEvent.press(screen.getByText('Verify'));
  expect(screen.getByLabelText('Signed in')).toBeTruthy();
  expect(haptics.success).toHaveBeenCalledTimes(1);
  expect(mockReplace).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByText('Verify'));
  await fireEvent.press(screen.getByLabelText('Change email'));
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  expect(mockBack).not.toHaveBeenCalled();

  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(mockDismissAll).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledWith('/home');

  await act(async () => {
    jest.advanceTimersByTime(2000);
  });
  expect(mockReplace).toHaveBeenCalledTimes(1);
});

test('success tick and pause also apply under reduced motion', async () => {
  (useReduceMotion as jest.Mock).mockReturnValue(true);
  mockSignIn.mockResolvedValue({ ok: true });
  await render(<Verify />);
  await fireEvent.changeText(screen.getByLabelText('6-digit code'), '123456');
  await fireEvent.press(screen.getByText('Verify'));
  expect(screen.getByLabelText('Signed in')).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(mockReplace).toHaveBeenCalledTimes(1);
});

test('unmounting during the pause cancels the navigation timer', async () => {
  mockSignIn.mockResolvedValue({ ok: true });
  const view = await render(<Verify />);
  await fireEvent.changeText(screen.getByLabelText('6-digit code'), '123456');
  await fireEvent.press(screen.getByText('Verify'));
  await view.unmount();
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(mockReplace).not.toHaveBeenCalled();
});

test('wrong code shakes and keeps the user on the screen', async () => {
  mockSignIn.mockResolvedValue({ ok: false, reason: 'wrong_code' });
  await render(<Verify />);
  await fireEvent.changeText(screen.getByLabelText('6-digit code'), '123456');
  await fireEvent.press(screen.getByText('Verify'));
  expect(screen.getByText("That code doesn't match. Try again.")).toBeTruthy();
  expect(haptics.error).toHaveBeenCalledTimes(1);
  expect(haptics.success).not.toHaveBeenCalled();
  expect(screen.queryByLabelText('Signed in')).toBeNull();
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(mockReplace).not.toHaveBeenCalled();
});

test('a pasted 6-digit code submits exactly once', async () => {
  mockSignIn.mockResolvedValue({ ok: true });
  await render(<Verify />);
  await fireEvent.changeText(screen.getByLabelText('6-digit code'), '123 456');
  await fireEvent.press(screen.getByText('Verify'));
  await fireEvent.press(screen.getByText('Verify'));
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  expect(mockSignIn).toHaveBeenCalledWith({ kind: 'email', value: 'name@gmail.com' }, '123456');
  expect(mockReplace).toHaveBeenCalledTimes(1);
});

test('typing 6 digits quickly submits exactly once', async () => {
  mockSignIn.mockResolvedValue({ ok: true });
  await render(<Verify />);
  const input = screen.getByLabelText('6-digit code');
  for (const typed of ['1', '12', '123', '1234', '12345', '123456']) {
    await fireEvent.changeText(input, typed);
  }
  await fireEvent.press(screen.getByText('Verify'));
  await fireEvent.press(screen.getByText('Verify'));
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledTimes(1);
});

test('success arriving after unmount navigates once with no tick timer or success haptic', async () => {
  let release: (v: unknown) => void = () => {};
  mockSignIn.mockReturnValue(new Promise((r) => (release = r)));
  const view = await render(<Verify />);
  try {
    await fireEvent.changeText(screen.getByLabelText('6-digit code'), '123456');
    // Call the handler directly: fireEvent.press wraps it in an act() that would wait for the
    // pending signIn and stay open past this test.
    let node = screen.getByText('Verify') as unknown as {
      props: { onClick?: (e: unknown) => void };
      parent: unknown;
    };
    while (!node.props.onClick) node = node.parent as typeof node;
    node.props.onClick({ stopPropagation: () => {}, nativeEvent: {} });
    await view.unmount();
    await act(async () => {
      release({ ok: true });
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith('/home');
    expect(haptics.success).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockReplace).toHaveBeenCalledTimes(1);
  } finally {
    // Runs even when an assertion failed: settle the deferred signIn, unmount, drop timers.
    release({ ok: true });
    await view.unmount();
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
  }
});

test('under StrictMode a correct code still shows the tick and fires the success haptic once', async () => {
  mockSignIn.mockResolvedValue({ ok: true });
  await render(
    <StrictMode>
      <Verify />
    </StrictMode>,
  );
  await fireEvent.changeText(screen.getByLabelText('6-digit code'), '123456');
  await fireEvent.press(screen.getByText('Verify'));
  expect(screen.getByLabelText('Signed in')).toBeTruthy();
  expect(haptics.success).toHaveBeenCalledTimes(1);
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(mockReplace).toHaveBeenCalledTimes(1);
});
