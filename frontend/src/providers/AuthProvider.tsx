"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useToast } from "./ToastProvider";
import { UserResponse, UserLoginRequest } from "@/types";
import { apiGet, apiPost } from "@/lib/api";

interface AuthContextType {
  user: UserResponse | null;
  loading: boolean;
  login: (credentials: UserLoginRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const { success, error } = useToast();

  const fetchProfile = async () => {
    try {
      const profile = await apiGet<UserResponse>("/auth/me");
      setUser(profile);
    } catch (err) {
      // Failed to get profile, clear tokens
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (credentials: UserLoginRequest) => {
    setLoading(true);
    try {
      const res = await apiPost<{ access_token: string; refresh_token: string }>("/auth/login", credentials);
      localStorage.setItem("accessToken", res.access_token);
      localStorage.setItem("refreshToken", res.refresh_token);
      
      // Fetch profile after login
      const profile = await apiGet<UserResponse>("/auth/me");
      setUser(profile);
      success("Logged in successfully!");
      window.location.href = "/dashboard";
    } catch (err: any) {
      error(err?.message || "Login failed. Please verify your credentials.");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await apiPost("/auth/logout", {});
    } catch {
      // Proceed with local logout even if server request fails
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      setUser(null);
      setLoading(false);
      window.location.href = "/login";
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
