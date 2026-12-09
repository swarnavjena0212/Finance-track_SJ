import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AuthTarget } from '../auth/validation';

export type Session = { target: AuthTarget; signedInAt: number };

const KEY = 'upi_tracker_session';

// expo-secure-store has no web implementation. On web (the dev preview only) fall back to
// localStorage, which is NOT encrypted. Native builds always use SecureStore.
const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return globalThis.localStorage.getItem(key);
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') return globalThis.localStorage.setItem(key, value);
    return SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    if (Platform.OS === 'web') return globalThis.localStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
  },
};

export async function saveSession(s: Session): Promise<void> {
  await storage.set(KEY, JSON.stringify(s));
}

export async function loadSession(): Promise<Session | null> {
  const raw = await storage.get(KEY);
  if (raw === null) return null;
  try {
    const data: unknown = JSON.parse(raw);
    return isSession(data) ? data : null;
  } catch {
    return null;
  }
}

function isSession(data: unknown): data is Session {
  if (typeof data !== 'object' || data === null) return false;
  const { target, signedInAt } = data as Record<string, unknown>;
  if (typeof signedInAt !== 'number') return false;
  if (typeof target !== 'object' || target === null) return false;
  const { kind, value } = target as Record<string, unknown>;
  return (kind === 'phone' || kind === 'email') && typeof value === 'string';
}

export async function clearSession(): Promise<void> {
  await storage.remove(KEY);
}
