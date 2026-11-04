import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loginAs: (role: UserRole) => Promise<void>;
  setAuthData: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (updatedUser: Partial<User>) => void;
  loading: boolean;
}



const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('urbanpulse_token'));
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('urbanpulse_user');
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }
    return null;
  });
  // Jika ada token dan data user tersimpan di local cache, loading tidak perlu memblokir
  const [loading, setLoading] = useState<boolean>(() => {
    const existingToken = localStorage.getItem('urbanpulse_token');
    const existingUser = localStorage.getItem('urbanpulse_user');
    return !!(existingToken && !existingUser);
  });

  // Fungsi internal login by role
  const performLogin = async (role: UserRole) => {
    try {
      const email = `${role}@urbanpulse.id`;
      const res = await api.post('/auth/login', {
        email,
        password: 'Password123!',
      });
      if (res.data.success) {
        const { accessToken, user: loggedUser } = res.data.data;
        localStorage.setItem('urbanpulse_token', accessToken);
        localStorage.setItem('urbanpulse_user', JSON.stringify(loggedUser));
        setToken(accessToken);
        setUser(loggedUser);
      }
    } catch (err: any) {
      console.error(`Gagal login otomatis sebagai ${role}:`, err);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const existingToken = localStorage.getItem('urbanpulse_token');
      if (existingToken) {
        try {
          const res = await api.get('/auth/me');
          if (res.data.success) {
            setUser(res.data.data);
            localStorage.setItem('urbanpulse_user', JSON.stringify(res.data.data));
            setLoading(false);
            return;
          }
        } catch (err: any) {
          // Hanya hapus sesi jika memang statusnya 401 (token expired/invalid)
          if (err.response?.status === 401) {
            console.warn('Session expired or invalid token');
            localStorage.removeItem('urbanpulse_token');
            localStorage.removeItem('urbanpulse_user');
            setToken(null);
            setUser(null);
          } else {
            console.warn('Network issue during session validation, retaining local cache:', err.message);
          }
        }
      }

      setLoading(false);
    };

    initAuth();
  }, []);

  const loginAs = async (role: UserRole) => {
    setLoading(true);
    await performLogin(role);
    setLoading(false);
  };

  const setAuthData = (newToken: string, newUser: User) => {
    localStorage.setItem('urbanpulse_token', newToken);
    localStorage.setItem('urbanpulse_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('urbanpulse_token');
    localStorage.removeItem('urbanpulse_user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const merged = { ...prev, ...updatedUser };
      localStorage.setItem('urbanpulse_user', JSON.stringify(merged));
      return merged;
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, loginAs, setAuthData, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );


};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
