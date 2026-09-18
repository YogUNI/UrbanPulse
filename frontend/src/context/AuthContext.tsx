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
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('urbanpulse_token'));
  const [loading, setLoading] = useState<boolean>(true);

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
            setLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Session expired or invalid token');
          localStorage.removeItem('urbanpulse_token');
          setToken(null);
          setUser(null);
        }
      }

      // Jangan pernah auto login sebagai role lain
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
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('urbanpulse_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...updatedUser } : null));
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
