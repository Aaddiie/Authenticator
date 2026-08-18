import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authService = {
  register: (username, email, password) =>
    API.post('/auth/register', { username, email, password }),

  login: (email, password) =>
    API.post('/auth/login', { email, password }),

  sendOTP: (email) =>
    API.post('/auth/send-otp', { email }),

  verifyEmailOTP: (email, otp) =>
    API.post('/auth/verify-email-otp', { email, otp }),

  verifyLoginOTP: (tempToken, otp) =>
    API.post('/auth/verify-login-otp', { tempToken, otp }),

  setup2FA: () =>
    API.post('/auth/setup-2fa'),

  enable2FA: (token, secret, backupCodes) =>
    API.post('/auth/enable-2fa', { token, secret, backupCodes }),

  verify2FA: (tempToken, token) =>
    API.post('/auth/verify-2fa', { tempToken, token }),

  getUser: () =>
    API.get('/auth/user'),

  disable2FA: (password) =>
    API.post('/auth/disable-2fa', { password }),

  logout: () => {
    localStorage.removeItem('token');
  },

  forgotPassword: (email) =>
    API.post('/auth/forgot-password', { email }),

  resetPassword: (email, otp, newPassword) =>
    API.post('/auth/reset-password', { email, otp, newPassword })
};

export default API;
