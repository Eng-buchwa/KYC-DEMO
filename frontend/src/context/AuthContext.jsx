import { createContext, useContext, useEffect, useState } from "react";

import apiClient, {
  TOKEN_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
} from "../api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [loading, setLoading] = useState(true);

  const clearSession = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  const restoreSession = async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!storedToken) {
      setLoading(false);
      return;
    }

    try {
      const { data } = await apiClient.get("/auth/me");
      setToken(storedToken);
      setUser(data);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    const { data: tokenResponse } = await apiClient.post("/auth/login", credentials);
    localStorage.setItem(TOKEN_STORAGE_KEY, tokenResponse.access_token);
    setToken(tokenResponse.access_token);

    try {
      const { data: currentUser } = await apiClient.get("/auth/me");
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      clearSession();
      throw error;
    }
  };

  const logout = () => {
    clearSession();
  };

  useEffect(() => {
    restoreSession();
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        logout,
        restoreSession,
      }}
    >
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
