import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from '../api/auth.js';

const AuthContext = createContext(null);

function isEmbeddedFrame() {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [sessionBlockedNotice, setSessionBlockedNotice] = useState('');

  const refreshSession = useCallback(async (signal) => {
    try {
      const data = await fetchCurrentUser({ signal });
      setUser(data?.authenticated ? data.user : null);
      if (data?.authenticated) {
        setSessionBlockedNotice('');
      }
      return data;
    } catch (error) {
      if (error?.name === 'AbortError') {
        return null;
      }
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchCurrentUser({ signal: controller.signal })
      .then((data) => {
        setUser(data?.authenticated ? data.user : null);
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setUser(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setAuthLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const verifyCookiePersisted = useCallback(async () => {
    try {
      const check = await fetchCurrentUser();
      if (!check?.authenticated) {
        const message = isEmbeddedFrame()
          ? 'Your browser blocked third-party session cookies inside the embedded preview. Open AnimeHub directly in its own browser tab for persistent sign-in.'
          : 'Your browser blocked the HttpOnly session cookie. Please allow same-site cookies for this site and sign in again.';
        setSessionBlockedNotice(message);
        setUser(null);
        throw new Error(message);
      }
      setSessionBlockedNotice('');
      return check.user;
    } catch (err) {
      if (err?.message) {
        throw err;
      }
      throw new Error('Could not verify your session cookie. Please try again.', { cause: err });
    }
  }, []);

  const login = useCallback(
    async (credentials) => {
      setSessionBlockedNotice('');
      const signedInUser = await loginUser(credentials);
      const verifiedUser = await verifyCookiePersisted();
      setUser(verifiedUser || signedInUser);
      return verifiedUser || signedInUser;
    },
    [verifyCookiePersisted]
  );

  const register = useCallback(
    async (payload) => {
      setSessionBlockedNotice('');
      const createdUser = await registerUser(payload);
      const verifiedUser = await verifyCookiePersisted();
      setUser(verifiedUser || createdUser);
      return verifiedUser || createdUser;
    },
    [verifyCookiePersisted]
  );

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setSessionBlockedNotice('');
  }, []);

  const value = useMemo(
    () => ({
      user,
      authLoading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      sessionBlockedNotice,
      login,
      register,
      logout,
      refreshSession,
    }),
    [user, authLoading, sessionBlockedNotice, login, register, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}
