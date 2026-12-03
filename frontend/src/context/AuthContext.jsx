import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  getStoredToken,
} from '../services/api';
import { userService } from '../services/userService';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(() => {
    try {
      const raw =
        localStorage.getItem(USER_STORAGE_KEY) ||
        sessionStorage.getItem(USER_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    userService
      .getProfile()
      .then((profile) => {
        setUser(profile);
        const storage = localStorage.getItem(TOKEN_STORAGE_KEY)
          ? localStorage
          : sessionStorage;
        storage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
      })
      .catch(() => {
        clearSession();
      })
      .finally(() => setLoading(false));
  }, [clearSession]);

  useEffect(() => {
    const handleExpired = () => {
      clearSession();
      toast.warning('Your session has expired. Please sign in again.');
    };
    window.addEventListener('seatsure:session-expired', handleExpired);
    return () => window.removeEventListener('seatsure:session-expired', handleExpired);
  }, [clearSession, toast]);

  const setSession = useCallback((authResponse, rememberMe = false) => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);

    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(TOKEN_STORAGE_KEY, authResponse.token);
    storage.setItem(USER_STORAGE_KEY, JSON.stringify(authResponse.user));
    setUser(authResponse.user);
  }, []);

  const updateUser = useCallback((updatedProfile) => {
    setUser(updatedProfile);
    const storage = localStorage.getItem(TOKEN_STORAGE_KEY)
      ? localStorage
      : sessionStorage;
    storage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedProfile));
  }, []);

  const logout = useCallback(() => {
    clearSession();
    toast.info('You have been signed out.');
  }, [clearSession, toast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isOrganizer: user?.role === 'ORGANIZER',
        setSession,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
