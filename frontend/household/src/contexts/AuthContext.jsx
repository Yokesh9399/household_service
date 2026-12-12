import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// Axios interceptor: attach JWT token to every request
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Axios interceptor: handle 401 globally
axios.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await axios.post('/api/auth/login', { email, password });
    const data = res.data;

    if (data.requiresOTP) {
      return { requiresOTP: true, userId: data.userId, otp: data.otp };
    }

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const register = async (formData) => {
    const res = await axios.post('/api/auth/register', formData);
    return res.data; // { requiresOTP: true, userId, otp }
  };

  const verifyOTP = async (userId, otp) => {
    const res = await axios.post('/api/auth/verify-otp', { userId, otp });
    const data = res.data;

    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
    }
    return data;
  };

  const logout = async () => {
    try { await axios.post('/api/auth/logout'); } catch (_) {}
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await axios.get('/api/auth/me');
      const updatedUser = res.data;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      return updatedUser;
    } catch (_) {}
  };

  // ── MOCK MODE: kept for demo/offline use ─────────────────────────────────
  const MOCK_USERS = {
    customer: { id: 'mock-customer', name: 'Demo Customer', email: 'customer@demo.com', role: 'customer' },
    provider: { id: 'mock-provider', name: 'Ravi Kumar', email: 'provider@demo.com', role: 'provider',
                providerStatus: 'verified', emergencyEligible: true, completedJobs: 12, averageRating: 4.7 },
    admin:    { id: 'mock-admin',    name: 'Demo Admin',    email: 'admin@demo.com',    role: 'admin' },
  };

  const loginAs = (role) => {
    const u = MOCK_USERS[role];
    localStorage.setItem('user', JSON.stringify(u));
    // No token stored — mock mode
    setUser(u);
  };
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <AuthContext.Provider value={{ user, loading, login, register, verifyOTP, logout, refreshUser, loginAs }}>
      {children}
    </AuthContext.Provider>
  );
};
