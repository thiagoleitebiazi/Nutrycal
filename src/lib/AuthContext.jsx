import React, { createContext, useState, useContext, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
const AuthContext = createContext();
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  useEffect(() => { checkAppState(); }, []);
  const checkAppState = async () => {
    try {
      setAuthError(null);
      const authed = await base44.auth.isAuthenticated();
      if (authed) { await checkUserAuth(); }
      else { setIsLoadingAuth(false); setIsAuthenticated(false); setAuthChecked(true); }
    } catch (error) { setAuthError({ type: 'unknown', message: error.message || 'Erro' }); setIsLoadingAuth(false); }
  };
  const checkUserAuth = async () => {
    try {
      setIsLoadingAuth(true);
      const currentUser = await base44.auth.me();
      setUser(currentUser); setIsAuthenticated(true); setIsLoadingAuth(false); setAuthChecked(true);
    } catch (error) {
      setIsLoadingAuth(false); setIsAuthenticated(false); setAuthChecked(true);
      if (error.status === 401 || error.status === 403) setAuthError({ type: 'auth_required', message: 'Authentication required' });
    }
  };
  const logout = (shouldRedirect = true) => { setUser(null); setIsAuthenticated(false); if (shouldRedirect) base44.auth.logout(window.location.href); else base44.auth.logout(); };
  const navigateToLogin = () => base44.auth.redirectToLogin(window.location.href);
  return (<AuthContext.Provider value={{ user, isAuthenticated, isLoadingAuth, authError, authChecked, logout, navigateToLogin, checkUserAuth, checkAppState }}>{children}</AuthContext.Provider>);
};
export const useAuth = () => { const context = useContext(AuthContext); if (!context) throw new Error('useAuth must be used within AuthProvider'); return context; };
