'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Session, SessionUser } from '@/lib/types';

interface BuyerSessionValue {
  session: Session;
  updateUser: (patch: Partial<SessionUser>) => void;
}

const BuyerSessionContext = createContext<BuyerSessionValue | null>(null);

export function BuyerSessionProvider({
  session: initial,
  children,
}: {
  session: Session;
  children: ReactNode;
}) {
  const [session, setSession] = useState(initial);

  const updateUser = useCallback((patch: Partial<SessionUser>) => {
    setSession((current) => ({ ...current, user: { ...current.user, ...patch } }));
  }, []);

  const value = useMemo(() => ({ session, updateUser }), [session, updateUser]);

  return <BuyerSessionContext.Provider value={value}>{children}</BuyerSessionContext.Provider>;
}

export function useBuyerSession(): BuyerSessionValue {
  const value = useContext(BuyerSessionContext);
  if (!value) throw new Error('useBuyerSession must be used inside BuyerSessionProvider');
  return value;
}
