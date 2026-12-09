import React from 'react';
import { Text } from 'react-native';
import { act, render, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';

import * as sessionModule from '../../services/session';
import { SessionProvider, useSession } from '../SessionContext';
import type { AuthTarget } from '../validation';
import type { VerifyResult } from '../../services/auth';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockStore.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockStore.delete(k);
  }),
}));

const KEY = 'upi_tracker_session';
const target: AuthTarget = { kind: 'phone', value: '9876543210' };

beforeEach(() => {
  mockStore.clear();
  jest.restoreAllMocks();
});

describe('session storage', () => {
  it('round-trips a session', async () => {
    const s = { target, signedInAt: 123 };
    await sessionModule.saveSession(s);
    expect(mockStore.has(KEY)).toBe(true);
    expect(await sessionModule.loadSession()).toEqual(s);
  });

  it('returns null when nothing is stored', async () => {
    expect(await sessionModule.loadSession()).toBeNull();
  });

  it('loads corrupt JSON as null', async () => {
    mockStore.set(KEY, '{not json');
    expect(await sessionModule.loadSession()).toBeNull();
  });

  it.each(['123', '"x"', '{}', '{"target":1}', '{"target":{"kind":"sms","value":"1"},"signedInAt":1}', '{"target":{"kind":"phone","value":5},"signedInAt":1}', '{"target":{"kind":"phone","value":"1"},"signedInAt":"1"}', 'null'])(
    'loads wrong-shape value %s as null',
    async (raw) => {
      mockStore.set(KEY, raw);
      expect(await sessionModule.loadSession()).toBeNull();
    },
  );

  it('clears the session', async () => {
    await sessionModule.saveSession({ target, signedInAt: 1 });
    await sessionModule.clearSession();
    expect(mockStore.has(KEY)).toBe(false);
    expect(await sessionModule.loadSession()).toBeNull();
  });
});

type Ctx = ReturnType<typeof useSession>;

async function setup(verify: VerifyResult, now = () => 555) {
  const verifyOtp = jest.fn(async () => verify);
  let ctx!: Ctx;
  function Probe() {
    ctx = useSession();
    return <Text>{ctx.isLoading ? 'loading' : 'ready'}</Text>;
  }
  await render(
    <SessionProvider auth={{ verifyOtp }} now={now}>
      <Probe />
    </SessionProvider>,
  );
  return { get ctx() { return ctx; }, verifyOtp };
}

describe('SessionProvider', () => {
  it('is loading until the stored session resolves, then restores it', async () => {
    mockStore.set(KEY, JSON.stringify({ target, signedInAt: 9 }));
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    (SecureStore.getItemAsync as jest.Mock).mockImplementationOnce(async (k: string) => {
      await gate;
      return mockStore.get(k) ?? null;
    });
    const h = await setup({ ok: true });
    expect(h.ctx.isLoading).toBe(true);
    expect(h.ctx.session).toBeNull();
    await act(async () => {
      release();
    });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    expect(h.ctx.session).toEqual({ target, signedInAt: 9 });
  });

  it('failed signIn leaves session null and never saves', async () => {
    const save = jest.spyOn(sessionModule, 'saveSession');
    const h = await setup({ ok: false, reason: 'wrong_code' });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    let result!: VerifyResult;
    await act(async () => {
      result = await h.ctx.signIn(target, '000000');
    });
    expect(result).toEqual({ ok: false, reason: 'wrong_code' });
    expect(h.ctx.session).toBeNull();
    expect(save).not.toHaveBeenCalled();
    expect(mockStore.size).toBe(0);
  });

  it('successful signIn sets and saves the session', async () => {
    const h = await setup({ ok: true });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    await act(async () => {
      await h.ctx.signIn(target, '123456');
    });
    expect(h.verifyOtp).toHaveBeenCalledWith(target, '123456');
    expect(h.ctx.session).toEqual({ target, signedInAt: 555 });
    expect(JSON.parse(mockStore.get(KEY)!)).toEqual({ target, signedInAt: 555 });
  });

  it('signOut clears state and storage', async () => {
    const h = await setup({ ok: true });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    await act(async () => {
      await h.ctx.signIn(target, '123456');
    });
    await act(async () => {
      await h.ctx.signOut();
    });
    expect(h.ctx.session).toBeNull();
    expect(mockStore.has(KEY)).toBe(false);
  });

  it('falls back to signed out when storage rejects on load', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockImplementationOnce(async () => {
      throw new Error('keystore broken');
    });
    const h = await setup({ ok: true });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    expect(h.ctx.session).toBeNull();
  });

  it('a late initial load does not overwrite a fresh signIn', async () => {
    mockStore.set(KEY, JSON.stringify({ target: { kind: 'email', value: 'old@x.com' }, signedInAt: 1 }));
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    (SecureStore.getItemAsync as jest.Mock).mockImplementationOnce(async (k: string) => {
      await gate;
      return mockStore.get(k) ?? null;
    });
    const h = await setup({ ok: true });
    await act(async () => {
      await h.ctx.signIn(target, '123456');
    });
    await act(async () => {
      release();
    });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    expect(h.ctx.session).toEqual({ target, signedInAt: 555 });
  });

  it('a late initial load does not resurrect a signed-out session', async () => {
    mockStore.set(KEY, JSON.stringify({ target, signedInAt: 1 }));
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    (SecureStore.getItemAsync as jest.Mock).mockImplementationOnce(async (k: string) => {
      const v = mockStore.get(k) ?? null;
      await gate;
      return v;
    });
    const h = await setup({ ok: true });
    await act(async () => {
      await h.ctx.signOut();
    });
    await act(async () => {
      release();
    });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    expect(h.ctx.session).toBeNull();
  });

  it('signOut clears in-memory session even if storage delete rejects', async () => {
    const h = await setup({ ok: true });
    await waitFor(() => expect(h.ctx.isLoading).toBe(false));
    await act(async () => {
      await h.ctx.signIn(target, '123456');
    });
    (SecureStore.deleteItemAsync as jest.Mock).mockImplementationOnce(async () => {
      throw new Error('delete failed');
    });
    await act(async () => {
      await expect(h.ctx.signOut()).rejects.toThrow('delete failed');
    });
    expect(h.ctx.session).toBeNull();
  });

  it('useSession outside a provider throws', async () => {
    function Bad() {
      useSession();
      return null;
    }
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(render(<Bad />)).rejects.toThrow('useSession must be used inside SessionProvider');
  });
});

