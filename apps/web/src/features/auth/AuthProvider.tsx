import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type PropsWithChildren,
  useContext,
  useMemo
} from "react";
import { apiFetch } from "../../lib/api";
import type { AuthResponse, AuthUser } from "./authTypes";

type LoginCredentials = {
  email: string;
  password: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  logout: () => Promise<void>;
  loginPending: boolean;
  logoutPending: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchMe() {
  try {
    const response = await apiFetch<AuthResponse>("/auth/me");
    return response.user;
  } catch (error) {
    return null;
  }
}

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchMe,
    retry: false
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      const response = await apiFetch<AuthResponse>("/auth/login", {
        method: "POST",
        body: credentials
      });
      return response.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["auth", "me"], user);
    }
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiFetch<{ ok: boolean }>("/auth/logout", {
        method: "POST"
      });
    },
    onSuccess: () => {
      queryClient.setQueryData(["auth", "me"], null);
    }
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      user: meQuery.data ?? null,
      isLoading: meQuery.isLoading,
      isAuthenticated: Boolean(meQuery.data),
      login: loginMutation.mutateAsync,
      logout: logoutMutation.mutateAsync,
      loginPending: loginMutation.isPending,
      logoutPending: logoutMutation.isPending
    }),
    [
      loginMutation.isPending,
      loginMutation.mutateAsync,
      logoutMutation.isPending,
      logoutMutation.mutateAsync,
      meQuery.data,
      meQuery.isLoading
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
