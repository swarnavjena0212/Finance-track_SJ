import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useReduceMotion } from '../../src/theme/motion';
import { authService } from '../../src/services/auth';
import SignIn from '../sign-in';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  Redirect: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../src/auth/SessionContext', () => ({ useSession: () => ({ session: null }) }));
jest.mock('../../src/services/auth', () => ({ authService: { sendOtp: jest.fn() } }));
jest.mock('../../src/utils/haptics', () => ({ haptics: { tap: jest.fn() } }));
jest.mock('../../src/theme/motion', () => {
  const actual = jest.requireActual('../../src/theme/motion');
  return { ...actual, useReduceMotion: jest.fn(actual.useReduceMotion) };
});

const sendOtp = authService.sendOtp as jest.Mock;
const { haptics } = jest.requireMock('../../src/utils/haptics');

beforeEach(() => {
  jest.clearAllMocks();
  (useReduceMotion as jest.Mock).mockReturnValue(false);
});

test('keeps the existing strings and labels', async () => {
  await render(<SignIn />);
  expect(screen.getByRole('header', { name: 'Track every rupee' })).toBeTruthy();
  expect(screen.getByText('All your UPI apps, one clear picture.')).toBeTruthy();
  expect(screen.getByLabelText('Mobile number')).toBeTruthy();
  expect(screen.getByText('Get OTP')).toBeTruthy();
  expect(screen.getByText('By continuing you agree to the Terms and Privacy policy')).toBeTruthy();
});

test('shows the trust badge', async () => {
  await render(<SignIn />);
  expect(screen.getByText('No password needed — sign in with a one-time code')).toBeTruthy();
});

test('email happy path taps, then pushes verify with the same params', async () => {
  sendOtp.mockResolvedValue({ ok: true, expiresAt: 1, resendAt: 42 });
  await render(<SignIn />);
  await fireEvent.press(screen.getByText('Email'));
  await fireEvent.changeText(screen.getByLabelText('Email address'), 'Name@Gmail.com');
  await fireEvent.press(screen.getByText('Get OTP'));
  await waitFor(() => expect(mockPush).toHaveBeenCalled());
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/verify',
    params: { kind: 'email', value: 'name@gmail.com', resendAt: '42' },
  });
  expect(haptics.tap).toHaveBeenCalledTimes(1);
});

test('renders with no entering animations under reduced motion', async () => {
  (useReduceMotion as jest.Mock).mockReturnValue(true);
  await render(<SignIn />);
  const withEntering = JSON.stringify(screen.toJSON()).includes('"entering"');
  expect(withEntering).toBe(false);
  expect(screen.getByText('Get OTP')).toBeTruthy();
});
