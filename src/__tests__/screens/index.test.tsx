import { render, screen } from '@testing-library/react-native';

import Index from '../../../app/index';

const mockSession = jest.fn();
const mockRedirect = jest.fn((_props: { href: string }) => null);
jest.mock('expo-router', () => ({
  Redirect: (props: { href: string }) => mockRedirect(props),
}));
jest.mock('../../auth/SessionContext', () => ({ useSession: () => mockSession() }));

beforeEach(() => jest.clearAllMocks());

test('shows the loading copy and the coin while the session loads', async () => {
  mockSession.mockReturnValue({ session: null, isLoading: true });
  await render(<Index />);
  expect(screen.getByText('Opening your account…')).toBeTruthy();
  expect(screen.getByTestId('hero-coin', { includeHiddenElements: true })).toBeTruthy();
  expect(mockRedirect).not.toHaveBeenCalled();
});

test('redirects by session once loaded', async () => {
  mockSession.mockReturnValue({ session: null, isLoading: false });
  await render(<Index />);
  expect(mockRedirect).toHaveBeenCalledWith({ href: '/sign-in' });
});
