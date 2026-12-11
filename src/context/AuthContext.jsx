import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchStaffMe,
  getStaffToken,
  setStaffToken,
  staffLogin,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStaffToken());
  const [staffUser, setStaffUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStaffToken()));

  useEffect(() => {
    let active = true;
    const currentToken = getStaffToken();
    if (!currentToken) {
      setAuthLoading(false);
      return;
    }

    fetchStaffMe()
      .then((res) => {
        if (active) {
          setStaffUser(res.user);
        }
      })
      .catch(() => {
        if (active) {
          setStaffToken('');
          setToken('');
          setStaffUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setAuthLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (username, password) => {
    const res = await staffLogin(username, password);
    setStaffToken(res.token);
    setToken(res.token);
    setStaffUser(res.user);
    return res.user;
  };

  const logout = () => {
    setStaffToken('');
    setToken('');
    setStaffUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        staffUser,
        authLoading,
        isAuthenticated: Boolean(token && staffUser),
        login,
        logout,
      }}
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
