import { createContext, useContext, useState } from "react";
import { getAuth, setAuth as store } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getAuth());
  const login = (a) => { store(a); setUser(a); };
  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      store(null);
      setUser(null);
    }
  };
  return (
    <Ctx.Provider value={{
      user,
      login,
      logout,
      isAdmin: user?.role === "ADMIN",
      isDgm: user?.role === "DGM",
      isAccountManager: user?.role === "ACCOUNT_MANAGER",
      canManageUsers: ["ADMIN", "DGM"].includes(user?.role),
    }}>
      {children}
    </Ctx.Provider>
  );
}
