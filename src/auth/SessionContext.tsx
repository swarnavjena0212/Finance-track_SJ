import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import authService, { type VerifyResult } from '../services/auth';
import { clearSession, loadSession, saveSession, type Session } from '../services/session';
import type { AuthTarget } from './validation';

type SessionValue = {
  session: Session | null;
  isLoading: boolean;
  signIn(target: AuthTarget, code: string): Promise<VerifyResult>;
  signOut(): Promise<void>;
};

type ProviderProps = {
  children: React.ReactNode;
  auth?: Pick<typeof authService, 'verifyOtp'>;
  now?: () => number;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children, auth = authService, now = Date.now }: ProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadSession().then((s) => {
      if (!active) return;
      setSession(s);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(
    async (target: AuthTarget, code: string): Promise<VerifyResult> => {
      const result = await auth.verifyOtp(target, code);
      if (result.ok) {
        const next: Session = { target, signedInAt: now() };
        await saveSession(next);
        setSession(next);
      }
      return result;
    },
    [auth, now],
  );

  const signOut = useCallback(async () => {
    await clearSession();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ session, isLoading, signIn, signOut }),
    [session, isLoading, signIn, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
