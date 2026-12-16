import { useState, useCallback, useMemo } from 'react';
import { AuthContext } from './AuthContextDef';
import { DEMO_USERS } from '../data/seedData';
import {
  authenticateDemoUser,
  loadInitialSession,
  registerStudentUser,
  saveSession,
} from '../services/campusFlowService';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadInitialSession());

  const login = useCallback((credentials) => {
    const nextUser = authenticateDemoUser(credentials);
    saveSession(nextUser);
    setUser(nextUser);
    return nextUser;
  }, []);

  const registerStudent = useCallback((payload) => {
    const nextUser = registerStudentUser(payload);
    saveSession(nextUser);
    setUser(nextUser);
    return nextUser;
  }, []);

  const switchDemoRole = useCallback((role) => {
    const nextUser = DEMO_USERS[role] || DEMO_USERS.student;
    saveSession(nextUser);
    setUser(nextUser);
    return nextUser;
  }, []);

  const updateUserProfile = useCallback((updates) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updates };
      saveSession(next);
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    saveSession(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      registerStudent,
      switchDemoRole,
      updateUserProfile,
      logout,
    }),
    [user, login, registerStudent, switchDemoRole, updateUserProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
