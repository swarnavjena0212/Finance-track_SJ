import { fireEvent, render, screen } from '@testing-library/react-native';

import Home from '../../../app/home';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, canDismiss: () => false, dismissAll: jest.fn() }),
  Redirect: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
}));
const mockSignOut = jest.fn();
jest.mock('../../auth/SessionContext', () => ({
  useSession: () => ({
    session: { target: { kind: 'email', value: 'name@gmail.com' } },
    signOut: mockSignOut,
  }),
}));

beforeEach(() => jest.clearAllMocks());

test('shows the welcome copy, the signed-in card and the coming-next card', async () => {
  await render(<Home />);
  expect(screen.getByText('Welcome in')).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Your money, in focus' })).toBeTruthy();
  expect(screen.getByLabelText('Signed in as name@gmail.com')).toBeTruthy();
  expect(screen.getByText('Coming next')).toBeTruthy();
  expect(screen.getByText('Your spending at a glance')).toBeTruthy();
  expect(screen.getByText('Charts by app and category arrive in the next update.')).toBeTruthy();
});

test('log out signs out and returns to sign-in', async () => {
  mockSignOut.mockResolvedValue(undefined);
  await render(<Home />);
  await fireEvent.press(screen.getByLabelText('Log out'));
  expect(mockSignOut).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledWith('/sign-in');
});
