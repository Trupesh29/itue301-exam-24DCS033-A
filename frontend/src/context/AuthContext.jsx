import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'swiftparc_auth';

const isTokenExpired = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload.exp) return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
};

const loadStoredAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { customer: null, token: null, role: null, expired: false };
    const parsed = JSON.parse(raw);
    if (!parsed.token) {
      localStorage.removeItem(STORAGE_KEY);
      return { customer: null, token: null, role: null, expired: false };
    }
    if (isTokenExpired(parsed.token)) {
      localStorage.removeItem(STORAGE_KEY);
      return { customer: null, token: null, role: null, expired: true };
    }
    return {
      customer: parsed.customer || null,
      token: parsed.token,
      role: parsed.customer?.role || null,
      expired: false,
    };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return { customer: null, token: null, role: null, expired: false };
  }
};

export function AuthProvider({ children }) {
  const initial = loadStoredAuth();
  const [auth, setAuth] = useState({
    customer: initial.customer,
    token: initial.token,
    role: initial.role,
  });
  const [sessionExpired, setSessionExpired] = useState(initial.expired);

  const login = (customer, token) => {
    const next = {
      customer,
      token,
      role: customer?.role || null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ customer, token }));
    setSessionExpired(false);
    setAuth(next);
  };

  const logout = (options = {}) => {
    localStorage.removeItem(STORAGE_KEY);
    setSessionExpired(Boolean(options.expired));
    setAuth({ customer: null, token: null, role: null });
  };

  const clearSessionExpired = () => setSessionExpired(false);

  return (
    <AuthContext.Provider
      value={{ ...auth, sessionExpired, login, logout, clearSessionExpired }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
