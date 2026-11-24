"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { authApi, type User } from "@/lib/api";

type AuthContextValue = {
  user: User | null;
  /** 初回のログイン状態チェックが完了しているか */
  isLoading: boolean;
  refresh: () => Promise<void>;
  setUser: (user: User | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const current = await authApi.getUser();
    setUser(current);
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadInitialUser() {
      const current = await authApi.getUser();
      if (!ignore) {
        setUser(current);
        setIsLoading(false);
      }
    }

    loadInitialUser();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, refresh, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
