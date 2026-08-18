import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import './OTPVerification.css';

const OTPVerification = ({ email, onVerified, isLoginOTP = false, tempToken = null }) => {
  const { verifyEmailOTP, verifyLoginOTP, sendOTP, error, setError } = useAuth();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const handleOTPChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(value);
  };

  const handleResendOTP = async () => {
    if (resendTimer > 0) return;
    
    setError('');
    setLoading(true);
    try {
      await sendOTP(email);
      setSuccess('✓ OTP resent to your email');
      setOtp('');
      
      // 60 second countdown
      let timer = 60;
      setResendTimer(timer);
      const interval = setInterval(() => {
        timer--;
        setResendTimer(timer);
        if (timer === 0) clearInterval(interval);
      }, 1000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      let result;
      if (isLoginOTP) {
        result = await verifyLoginOTP(tempToken, otp);
      } else {
        await verifyEmailOTP(email, otp);
        result = { success: true };
      }

      if (result.requires2FA) {
        // Still need 2FA verification
        onVerified(result);
      } else {
        // Verification complete
        setSuccess('✓ Email verified successfully!');
        setTimeout(() => onVerified(result), 1500);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="otp-container">
      <div className="otp-card">
        <div className="card-header">
          <h2>📧 Email Verification</h2>
          <p className="subtitle">Enter the OTP sent to your email</p>
          <p className="email-display">{email}</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleVerify}>
          <div className="form-group">
            <label className="form-label">One-Time Password (OTP)</label>
            <div className="otp-input-group">
              <input
                type="text"
                inputMode="numeric"
                maxLength="6"
                value={otp}
                onChange={handleOTPChange}
                placeholder="000000"
                className="otp-input"
                required
              />
              <span className="otp-length">{otp.length}/6</span>
            </div>
            <p className="otp-hint">⏱️ OTP expires in 10 minutes</p>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading || otp.length !== 6}
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>

        <div className="resend-section">
          <p>Didn't receive OTP?</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleResendOTP}
            disabled={loading || resendTimer > 0}
          >
            {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OTPVerification;
