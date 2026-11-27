import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("vew_token");
    if (token) {
      api
        .get("/auth/me")
        .then(({ data }) => {
          if (data.user && data.user.role === "admin") {
            setUser(data.user);
          } else {
            localStorage.removeItem("vew_token");
            setUser(null);
          }
        })
        .catch(() => {
          localStorage.removeItem("vew_token");
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    if (data.require2FA) {
      return data;
    }
    if (!data.user || data.user.role !== "admin") {
      throw new Error("Access denied. Only administrators can log in to the admin panel.");
    }
    localStorage.setItem("vew_token", data.token);
    setUser(data.user);
    return data;
  };

  const verify2FA = async ({ email, otp }) => {
    const { data } = await api.post("/auth/verify-2fa", { email, otp });
    if (!data.user || data.user.role !== "admin") {
      throw new Error("Access denied. Only administrators can log in to the admin panel.");
    }
    localStorage.setItem("vew_token", data.token);
    setUser(data.user);
    return data.user;
  };

  const resend2FA = async (email) => {
    const { data } = await api.post("/auth/resend-2fa", { email });
    return data;
  };

  const logout = () => {
    localStorage.removeItem("vew_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, verify2FA, resend2FA, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
