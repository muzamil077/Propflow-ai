'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { Session } from '@/lib/types';

/**
 * One shared public-session request for marketplace components (header, hearts,
 * saved-search dialog). The cookie is httpOnly, so the browser can only learn
 * who is signed in through /auth/me.
 */
let cached: Session | null | undefined;
let pending: Promise<Session | null> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot() {
  return cached;
}

export function loadPublicSession(force = false): Promise<Session | null> {
  if (!force) {
    if (cached !== undefined) return Promise.resolve(cached);
    if (pending) return pending;
  }

  pending = fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
    .then(async (response) => (response.ok ? ((await response.json()) as Session) : null))
    .catch(() => null)
    .then((session) => {
      cached = session;
      pending = null;
      emit();
      return session;
    });

  return pending;
}

export function refreshPublicSession() {
  return loadPublicSession(true);
}

export function clearPublicSession() {
  cached = null;
  pending = null;
  emit();
}

export function usePublicSession(): {
  session: Session | null | undefined;
  loading: boolean;
} {
  const session = useSyncExternalStore(subscribe, snapshot, () => undefined);

  useEffect(() => {
    void loadPublicSession();
  }, []);

  return { session, loading: session === undefined };
}
