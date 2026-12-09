import * as SecureStore from 'expo-secure-store';

import type { AuthTarget } from '../auth/validation';

export type Session = { target: AuthTarget; signedInAt: number };

const KEY = 'upi_tracker_session';

export async function saveSession(s: Session): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(s));
}

export async function loadSession(): Promise<Session | null> {
  const raw = await SecureStore.getItemAsync(KEY);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
