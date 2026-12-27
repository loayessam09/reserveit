import { createContext, useContext, useEffect, useState } from 'react';
import * as authApi from '../api/auth';
import { getToken, saveToken, clearToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    authApi
      .getMe()
      .then((data) => setUser(data.user))
      .catch(() => clearToken())
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('reserveit:logout', onLogout);
    return () => window.removeEventListener('reserveit:logout', onLogout);
  }, []);

  async function login(email, password) {
    const data = await authApi.login({ email, password });
    saveToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(form) {
    const data = await authApi.register(form);
    saveToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    try {
      await authApi.logout();
    } finally {
      clearToken();
      setUser(null);
    }
  }

  const value = {
    user,
    checking,
    isLoggedIn: !!user,
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
