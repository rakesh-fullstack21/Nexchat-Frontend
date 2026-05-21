import { createContext, useContext, useState } from "react";
import axios from "axios";

const AuthContext = createContext();
const API = "http://localhost:5000";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nexchat_user")); }
    catch { return null; }
  });

  const token = localStorage.getItem("nexchat_token");

  const register = async (name, email, password) => {
    const { data } = await axios.post(`${API}/api/auth/register`, { name, email, password });
    localStorage.setItem("nexchat_user", JSON.stringify(data.user));
    localStorage.setItem("nexchat_token", data.token);
    setUser(data.user);
  };

  const login = async (email, password) => {
    const { data } = await axios.post(`${API}/api/auth/login`, { email, password });
    localStorage.setItem("nexchat_user", JSON.stringify(data.user));
    localStorage.setItem("nexchat_token", data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);