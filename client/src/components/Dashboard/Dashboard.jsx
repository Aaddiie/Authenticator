import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/api';
import './Dashboard.css';

const Dashboard = () => {
  const { user, logout, setError, error, fetchUser } = useAuth();
  const [showSetup2FA, setShowSetup2FA] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState([]);
  const [twoFACode, setTwoFACode] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [showDisable, setShowDisable] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');

  const handleSetup2FA = async () => {
    setError('');
    setLoading(true);
    try {
      const response = await authService.setup2FA();
      setQrCode(response.data.qrCode);
      setSecret(response.data.secret);
      setBackupCodes(response.data.backupCodes);
      setShowSetup2FA(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to setup 3FA');
    } finally {
      setLoading(false);
    }
  };

  const handleEnable2FA = async () => {
    setError('');
    if (!twoFACode.trim() || twoFACode.length < 6) {
      setError('Please enter a valid 6-digit code');
      return;
    }

    setLoading(true);
    try {
      await authService.enable2FA(twoFACode, secret, backupCodes);
      setSuccess('✓ 3FA enabled successfully!');
      setShowSetup2FA(false);
      setTwoFACode('');
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to enable 3FA');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async () => {
    setError('');
    if (!disablePassword.trim()) {
      setError('Please enter your password');
      return;
    }

    setLoading(true);
    try {
      await authService.disable2FA(disablePassword);
      setSuccess('✓ 3FA disabled successfully');
      setDisablePassword('');
      setShowDisable(false);
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to disable 3FA');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    const text = backupCodes.join('\n');
    navigator.clipboard.writeText(text);
    setSuccess('✓ Backup codes copied to clipboard!');
  };

  if (!user) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="header-content">
          <h1>🔐 Authenticator Dashboard</h1>
          <p>Secure your account with 3FA (Email OTP + Authenticator)</p>
        </div>
        <button className="btn btn-logout" onClick={logout}>Logout</button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Profile Card */}
      <div className="card profile-card">
        <div className="card-title">
          <h2>👤 Profile Information</h2>
        </div>
        <div className="profile-info">
          <div className="info-item">
            <label>Username</label>
            <p>{user.username}</p>
          </div>
          <div className="info-item">
            <label>Email Address</label>
            <p>{user.email}</p>
          </div>
          <div className="info-item">
            <label>3FA Status</label>
            <p className={user.twoFAEnabled ? 'status-enabled' : 'status-disabled'}>
              {user.twoFAEnabled ? '✓ Enabled' : '✗ Disabled'}
            </p>
          </div>
        </div>
      </div>

      {/* 3FA Card - Authenticator App Setup */}
      {!showSetup2FA ? (
        <div className="card twofa-card">
          <div className="card-title">
            <h2>🔑 Three-Factor Authentication</h2>
          </div>
          {!user.twoFAEnabled ? (
            <div>
              <p className="card-description">
                Enable 3FA to add an extra layer of security. Use Microsoft Authenticator, Google Authenticator, or any TOTP app.
              </p>
              <button 
                className="btn btn-primary"
                onClick={handleSetup2FA}
                disabled={loading}
              >
                {loading ? 'Setting up...' : 'Enable 3FA Now'}
              </button>
            </div>
          ) : (
            <div>
              <p className="card-description">✓ Your account is secured with 3FA (Email OTP + Authenticator)</p>
              <button 
                className="btn btn-danger"
                onClick={() => setShowDisable(!showDisable)}
              >
                Disable 3FA
              </button>
              {showDisable && (
                <div className="disable-form">
                  <p className="form-label">Confirm with your password</p>
                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={disablePassword}
                    onChange={(e) => setDisablePassword(e.target.value)}
                    className="form-input"
                  />
                  <div className="disable-actions">
                    <button 
                      className="btn btn-danger btn-small"
                      onClick={handleDisable2FA}
                      disabled={loading}
                    >
                      {loading ? 'Disabling...' : 'Confirm Disable'}
                    </button>
                    <button 
                      className="btn btn-secondary btn-small"
                      onClick={() => {
                        setShowDisable(false);
                        setDisablePassword('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="card setup-card">
          <div className="card-title">
            <h2>⚙️ Setup Two-Factor Authentication</h2>
          </div>

          {/* Step 1 */}
          <div className="setup-step">
            <div className="step-badge">1</div>
            <div className="step-content">
              <h3>Download Authenticator App</h3>
              <p>Download Microsoft Authenticator, Google Authenticator, or Authy</p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="setup-step">
            <div className="step-badge">2</div>
            <div className="step-content">
              <h3>Scan QR Code</h3>
              <p>Open your authenticator app and scan this QR code:</p>
              <div className="qr-container">
                <img src={qrCode} alt="QR Code" className="qr-code" />
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="setup-step">
            <div className="step-badge">3</div>
            <div className="step-content">
              <h3>Manual Entry</h3>
              <p>If QR code doesn't work, enter this code manually:</p>
              <div className="manual-code">
                <code>{secret}</code>
              </div>
            </div>
          </div>

          {/* Step 4 */}
          <div className="setup-step">
            <div className="step-badge">4</div>
            <div className="step-content">
              <h3>Enter Verification Code</h3>
              <p>Enter the 6-digit code from your authenticator app:</p>
              <input
                type="text"
                placeholder="000000"
                value={twoFACode}
                onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength="6"
                className="form-input code-input"
              />
            </div>
          </div>

          {/* Step 5 */}
          <div className="setup-step backup-step">
            <div className="step-badge">5</div>
            <div className="step-content">
              <h3>Save Backup Codes</h3>
              <p>⚠️ Store these codes in a safe place. Use them if you lose access to your authenticator:</p>
              <div className="backup-codes">
                {backupCodes.map((code, idx) => (
                  <div key={idx} className="backup-code">{code}</div>
                ))}
              </div>
              <button 
                className="btn btn-secondary btn-small"
                onClick={copyToClipboard}
              >
                Copy All Codes
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="setup-actions">
            <button 
              className="btn btn-primary"
              onClick={handleEnable2FA}
              disabled={loading || twoFACode.length !== 6}
            >
              {loading ? 'Enabling 3FA...' : 'Enable 3FA'}
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => {
                setShowSetup2FA(false);
                setTwoFACode('');
                setError('');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
