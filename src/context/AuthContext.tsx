import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { fetchJson, fetchApi, getToken, setToken, removeToken } from "@/lib/api";

export interface User {
  id: number;
  email: string;
  name: string | null;
  role?: string;
  status?: string;
  created_at: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<{ needsApproval: boolean }>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(() => getToken());
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const t = getToken();
    if (!t) {
      setUser(null);
      setTokenState(null);
      setLoading(false);
      return;
    }
    try {
      const res = await fetchApi("/api/auth/me");
      const data = (await res.json().catch(() => ({}))) as { user?: User };
      if (res.status === 401 || res.status === 403) {
        removeToken();
        setUser(null);
        setTokenState(null);
      } else if (res.ok && data.user) {
        setUser(data.user);
        setTokenState(t);
      } else {
        setUser(null);
        setTokenState(t);
      }
    } catch {
      setUser(null);
      setTokenState(t);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await fetchJson<{
        user: User;
        token: string;
      }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      setToken(data.token);
      setTokenState(data.token);
      setUser(data.user);
    },
    []
  );

  const register = useCallback(
    async (email: string, password: string, name?: string): Promise<{ needsApproval: boolean }> => {
      const data = await fetchJson<{
        message: string;
        user: User;
        token?: string;
      }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          name: name?.trim() || undefined,
        }),
      });
      if (data.token) {
        setToken(data.token);
        setTokenState(data.token);
        setUser(data.user);
        return { needsApproval: false };
      }
      return { needsApproval: true };
    },
    []
  );

  const logout = useCallback(() => {
    removeToken();
    setTokenState(null);
    setUser(null);
  }, []);

  const value: AuthState = {
    user,
    token,
    loading,
    isAuthenticated: !!user && !!token,
    login,
    register,
    logout,
    loadUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return context;
}
