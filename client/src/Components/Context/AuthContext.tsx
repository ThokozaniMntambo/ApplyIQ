import { useCallback, createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

interface User {
  _id: string;
  name: string;
  email: string;
  token: string;
  demo?: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (userData: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved =
      sessionStorage.getItem("applyiq_user") ??
      localStorage.getItem("applyiq_user");
    return saved ? JSON.parse(saved) : null;
  });

  const login = (userData: User) => {
    setUser(userData);
    sessionStorage.removeItem("applyiq_user");
    (userData.demo ? sessionStorage : localStorage).setItem(
      "applyiq_user",
      JSON.stringify(userData),
    );
  };

  const logout = useCallback(() => {
    setUser(null);
    sessionStorage.removeItem("applyiq_user");
    localStorage.removeItem("applyiq_user");
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
