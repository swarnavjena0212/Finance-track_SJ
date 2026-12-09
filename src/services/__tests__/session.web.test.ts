import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { clearSession, loadSession, saveSession } from '../session';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const KEY = 'upi_tracker_session';
const store = new Map<string, string>();
const fakeLocalStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

describe('session storage on web', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

  beforeEach(() => {
    store.clear();
    jest.replaceProperty(Platform, 'OS', 'web');
    Object.defineProperty(globalThis, 'localStorage', {
      value: fakeLocalStorage,
      configurable: true,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('saves, loads and clears through localStorage, never SecureStore', async () => {
    const s = { target: { kind: 'email' as const, value: 'riya@gmail.com' }, signedInAt: 1 };

    await saveSession(s);
    expect(store.has(KEY)).toBe(true);
    expect(await loadSession()).toEqual(s);

    await clearSession();
    expect(store.has(KEY)).toBe(false);
    expect(await loadSession()).toBeNull();

    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(SecureStore.getItemAsync).not.toHaveBeenCalled();
    expect(SecureStore.deleteItemAsync).not.toHaveBeenCalled();
  });
});
