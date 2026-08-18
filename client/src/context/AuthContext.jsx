import { createContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await authService.getUser();
      setUser(response.data);
      setIsLoggedIn(true);
      setError('');
    } catch (err) {
      localStorage.removeItem('token');
      setIsLoggedIn(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setError('');
    try {
      const response = await authService.login(email, password);
      if (response.data.requiresEmailOTP) {
        return { requiresEmailOTP: true, tempToken: response.data.tempToken, email: response.data.email };
      }
      if (response.data.requires2FA) {
        return { requires2FA: true, tempToken: response.data.tempToken };
      }
      localStorage.setItem('token', response.data.token);
      await fetchUser();
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Login failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const register = async (username, email, password) => {
    setError('');
    try {
      const response = await authService.register(username, email, password);
      return { success: true, requiresEmailVerification: response.data.requiresEmailVerification, email: response.data.email };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Registration failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const sendOTP = async (email) => {
    setError('');
    try {
      await authService.sendOTP(email);
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to send OTP';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const verifyEmailOTP = async (email, otp) => {
    setError('');
    try {
      const response = await authService.verifyEmailOTP(email, otp);
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'OTP verification failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const verifyLoginOTP = async (tempToken, otp) => {
    setError('');
    try {
      const response = await authService.verifyLoginOTP(tempToken, otp);
      if (response.data.requires2FA) {
        return { requires2FA: true, tempToken: response.data.tempToken };
      }
      localStorage.setItem('token', response.data.token);
      await fetchUser();
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'OTP verification failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const verify2FA = async (tempToken, token) => {
    setError('');
    try {
      const response = await authService.verify2FA(tempToken, token);
      localStorage.setItem('token', response.data.token);
      await fetchUser();
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Verification failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const logout = () => {
    authService.logout();
    setIsLoggedIn(false);
    setUser(null);
    setError('');
  };

  const forgotPassword = async (email) => {
    setError('');
    try {
      const response = await authService.forgotPassword(email);
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to send reset OTP';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const resetPassword = async (email, otp, newPassword) => {
    setError('');
    try {
      const response = await authService.resetPassword(email, otp, newPassword);
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Password reset failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  const value = {
    isLoggedIn,
    user,
    loading,
    error,
    setError,
    login,
    register,
    sendOTP,
    verifyEmailOTP,
    verifyLoginOTP,
    verify2FA,
    forgotPassword,
    resetPassword,
    logout,
    fetchUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
