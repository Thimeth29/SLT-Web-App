import { createContext, useContext, useState } from "react";
import { getAuth, setAuth as store } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getAuth());
  const login = (a) => { store(a); setUser(a); };
  const logout = () => { store(null); setUser(null); };
  return <Ctx.Provider value={{ user, login, logout, isAdmin: user?.role === "ADMIN" }}>{children}</Ctx.Provider>;
}
