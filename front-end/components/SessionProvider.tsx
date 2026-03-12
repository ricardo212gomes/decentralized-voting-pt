'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { AppSession } from '@/lib/session-types';

const SessionContext = createContext<AppSession>(null);

export function SessionProvider({
  session,
  children,
}: {
  session: AppSession;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);

  if (!session) {
    throw new Error('useSession must be used within SessionProvider');
  }

  return session;
}
