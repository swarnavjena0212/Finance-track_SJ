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
  await SecureStore.deleteItemAsync(KEY);
}
