'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  fetchUserAttributes,
  getCurrentUser,
  signOut,
} from 'aws-amplify/auth';
import { AmbientProvider } from '@/components/layout/AmbientCanvases';
import {
  ensureAmplifyConfigured,
  isAmplifyConfigured,
} from '@/lib/amplify-client';

ensureAmplifyConfigured();

export interface AuthSessionUser {
  userId: string;
  email: string;
  givenName?: string;
}

interface AuthContextValue {
  isConfigured: boolean;
  loading: boolean;
  user: AuthSessionUser | null;
  refreshAuth: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside Providers');
  }
  return ctx;
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(isAmplifyConfigured);
  const [user, setUser] = useState<AuthSessionUser | null>(null);

  const refreshAuth = useCallback(async () => {
    if (!ensureAmplifyConfigured()) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const current = await getCurrentUser();
      const attrs = await fetchUserAttributes().catch(() => ({}));
      const email =
        (attrs as Record<string, string | undefined>).email ??
        current.signInDetails?.loginId ??
        '';
      const givenName = (attrs as Record<string, string | undefined>).given_name;
      setUser({
        userId: current.userId,
        email,
        givenName,
      });
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ensureAmplifyConfigured()) return;
    let cancelled = false;
    (async () => {
      try {
        const current = await getCurrentUser();
        const attrs = await fetchUserAttributes().catch(() => ({}));
        if (cancelled) return;
        const email =
          (attrs as Record<string, string | undefined>).email ??
          current.signInDetails?.loginId ??
          '';
        const givenName = (attrs as Record<string, string | undefined>).given_name;
        setUser({
          userId: current.userId,
          email,
          givenName,
        });
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signOutUser = useCallback(async () => {
    if (isAmplifyConfigured) {
      await signOut();
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isAmplifyConfigured,
        loading,
        user,
        refreshAuth,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AmbientProvider>
      <AuthProvider>{children}</AuthProvider>
    </AmbientProvider>
  );
}
