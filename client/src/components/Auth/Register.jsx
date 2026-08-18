import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import OTPVerification from './OTPVerification';
import './Register.css';

const Register = ({ onSwitchToLogin }) => {
  const { register, error, setError } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [requiresEmailOTP, setRequiresEmailOTP] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const result = await register(formData.username, formData.email, formData.password);
      if (result.requiresEmailVerification) {
        setRequiresEmailOTP(true);
        setRegisteredEmail(result.email);
      } else {
        setSuccess('✓ Registration successful! Redirecting to login...');
        setFormData({ username: '', email: '', password: '', confirmPassword: '' });
        setTimeout(() => onSwitchToLogin(), 2000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOTPVerified = () => {
    setSuccess('✓ Email verified! Redirecting to login...');
    setFormData({ username: '', email: '', password: '', confirmPassword: '' });
    setTimeout(() => onSwitchToLogin(), 1500);
  };

  if (requiresEmailOTP) {
    return (
      <OTPVerification
        email={registeredEmail}
        onVerified={handleOTPVerified}
        isLoginOTP={false}
      />
    );
  }

  return (
    <div className="register-container">
      <div className="register-card">
        <div className="card-header">
          <h2>👤 Create Account</h2>
          <p className="subtitle">Join our secure platform</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              name="username"
              placeholder="Choose a unique username"
              value={formData.username}
              onChange={handleChange}
              className="form-input"
              required
            />
          </div>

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

          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              placeholder="••••••••"
              value={formData.confirmPassword}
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
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-switch">
          <p>Already have an account? <span className="link" onClick={onSwitchToLogin}>Login here</span></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
