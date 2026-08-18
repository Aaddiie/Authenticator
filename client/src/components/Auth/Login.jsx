import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import OTPVerification from './OTPVerification';
import './Login.css';

const Login = ({ onSwitchToRegister }) => {
  const {
    login,
    verify2FA,
    forgotPassword,
    resetPassword,
    error,
    setError
  } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [requiresEmailOTP, setRequiresEmailOTP] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [twoFACode, setTwoFACode] = useState('');
  const [loginEmail, setLoginEmail] = useState('');

  // forgot password states
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetOTP, setResetOTP] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [resetStage, setResetStage] = useState('request'); // 'request' | 'verify'
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleResetFieldChange = (e) => {
    const { name, value } = e.target;
    switch (name) {
      case 'resetEmail':
        setResetEmail(value);
        break;
      case 'resetOTP':
        setResetOTP(value);
        break;
      case 'resetNewPassword':
        setResetNewPassword(value);
        break;
      case 'resetConfirmPassword':
        setResetConfirmPassword(value);
        break;
      default:
        break;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(formData.email, formData.password);
      if (result.requiresEmailOTP) {
        setRequiresEmailOTP(true);
        setTempToken(result.tempToken);
        setLoginEmail(result.email);
      } else if (result.requires2FA) {
        setRequires2FA(true);
        setTempToken(result.tempToken);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setError('');
    setResetLoading(true);
    setResetSuccess('');

    try {
      await forgotPassword(resetEmail);
      setResetStage('verify');
      setResetSuccess('OTP sent – check your email');
    } catch (err) {
      console.error(err);
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (resetNewPassword !== resetConfirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setResetLoading(true);
    try {
      await resetPassword(resetEmail, resetOTP, resetNewPassword);
      // after successful reset, go back to login
      setShowReset(false);
      setResetStage('request');
      setResetEmail('');
      setResetOTP('');
      setResetNewPassword('');
      setResetConfirmPassword('');
    } catch (err) {
      console.error(err);
    } finally {
      setResetLoading(false);
    }
  };

  const handleOTPVerified = (result) => {
    if (result.requires2FA) {
      // Switch to 2FA verification
      setRequiresEmailOTP(false);
      setRequires2FA(true);
      setTempToken(result.tempToken);
    }
    // else login complete, AuthContext will handle redirect
  };

  const handle2FAVerify = async () => {
    if (!twoFACode.trim()) {
      setError('Please enter the verification code');
      return;
    }
    setLoading(true);
    try {
      await verify2FA(tempToken, twoFACode);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (requiresEmailOTP) {
    return (
      <OTPVerification
        email={loginEmail}
        onVerified={handleOTPVerified}
        isLoginOTP={true}
        tempToken={tempToken}
      />
    );
  }

  if (requires2FA) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="card-header">
            <h2>🔐 Two-Factor Authentication</h2>
            <p className="subtitle">Enter the code from your authenticator app</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-group">
            <label className="form-label">Verification Code</label>
            <input
              type="text"
              placeholder="000000 or backup code"
              value={twoFACode}
              onChange={(e) => setTwoFACode(e.target.value)}
              maxLength="10"
              className="form-input code-input"
            />
          </div>

          <button 
            className="btn btn-primary btn-block"
            onClick={handle2FAVerify}
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Verify Code'}
          </button>

          <button 
            className="btn btn-secondary btn-block"
            onClick={() => {
              setRequires2FA(false);
              setTwoFACode('');
              setError('');
            }}
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  if (showReset) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="card-header">
            <h2>🔑 Reset Password</h2>
            <p className="subtitle">
              {resetStage === 'request'
                ? 'Enter your email to receive an OTP'
                : 'Enter OTP and new password'}
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {resetSuccess && <div className="alert alert-success">{resetSuccess}</div>}

          {resetStage === 'request' ? (
            <form onSubmit={handleResetRequest}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  name="resetEmail"
                  placeholder="your@email.com"
                  value={resetEmail}
                  onChange={handleResetFieldChange}
                  className="form-input"
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={resetLoading}
              >
                {resetLoading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit}>
              <div className="form-group">
                <label className="form-label">OTP Code</label>
                <input
                  type="text"
                  name="resetOTP"
                  placeholder="000000"
                  value={resetOTP}
                  onChange={handleResetFieldChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  name="resetNewPassword"
                  placeholder="••••••••"
                  value={resetNewPassword}
                  onChange={handleResetFieldChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  type="password"
                  name="resetConfirmPassword"
                  placeholder="••••••••"
                  value={resetConfirmPassword}
                  onChange={handleResetFieldChange}
                  className="form-input"
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={resetLoading}
              >
                {resetLoading ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
          )}

          <button
            className="btn btn-secondary btn-block"
            onClick={() => {
              setShowReset(false);
              setError('');
              setResetStage('request');
            }}
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="card-header">
          <h2>🔐 Login</h2>
          <p className="subtitle">Secure 3FA Authenticator</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="your@email.com"
              value={formData.email}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              name="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="auth-switch">
          <p>
            <span
              className="link"
              onClick={() => {
                setShowReset(true);
                setError('');
                setResetSuccess('');
                setResetEmail('');
                setResetOTP('');
                setResetNewPassword('');
                setResetConfirmPassword('');
                setResetStage('request');
              }}
            >
              Forgot password?
            </span>
          </p>
          <p>Don't have an account? <span className="link" onClick={onSwitchToRegister}>Register here</span></p>
        </div>
      </div>
    </div>
  );
};

export default Login;
