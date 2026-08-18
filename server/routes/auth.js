const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { generateOTP, sendOTPEmail, sendResetEmail } = require('../services/emailService');

const router = express.Router();

// Generate backup codes
function generateBackupCodes() {
  const codes = [];
  for (let i = 0; i < 10; i++) {
    codes.push(Math.random().toString(36).substring(2, 15).toUpperCase());
  }
  return codes;
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Generate OTP for email verification
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    
    const user = new User({
      username,
      email,
      password: hashedPassword,
      emailOTP: otp,
      emailOTPExpiry: otpExpiry
    });

    await user.save();
    
    // Send OTP email
    try {
      await sendOTPEmail(email, otp);
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
      // Continue with registration even if email fails
    }

    res.status(201).json({ 
      message: 'User registered successfully. Verify your email with OTP.',
      requiresEmailVerification: true,
      email: email
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Send OTP to email
router.post('/send-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.emailVerified) {
      return res.status(400).json({ error: 'Email already verified' });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    user.emailOTP = otp;
    user.emailOTPExpiry = otpExpiry;
    await user.save();

    // Send OTP email
    try {
      await sendOTPEmail(email, otp);
      res.json({ message: 'OTP sent to your email' });
    } catch (emailError) {
      res.status(500).json({ error: 'Failed to send OTP email' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Forgot password - send reset OTP
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate reset OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    user.resetOTP = otp;
    user.resetOTPExpiry = otpExpiry;
    await user.save();

    try {
      await sendResetEmail(email, otp);
      res.json({ message: 'Password reset OTP sent to email' });
    } catch (emailError) {
      res.status(500).json({ error: 'Failed to send reset email' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reset password using OTP
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, OTP and new password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // check OTP expiry
    if (!user.resetOTPExpiry || user.resetOTPExpiry < new Date()) {
      return res.status(400).json({ error: 'OTP has expired' });
    }

    if (user.resetOTP !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    // update password
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;

    // clear reset fields
    user.resetOTP = null;
    user.resetOTPExpiry = null;

    await user.save();

    res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify Email OTP
router.post('/verify-email-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if OTP is expired
    if (!user.emailOTPExpiry || user.emailOTPExpiry < new Date()) {
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Verify OTP
    if (user.emailOTP !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    // Mark email as verified
    user.emailVerified = true;
    user.emailOTP = null;
    user.emailOTPExpiry = null;
    await user.save();

    res.json({ message: 'Email verified successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if email is verified (1FA)
    if (!user.emailVerified) {
      // Generate and send OTP
      const otp = generateOTP();
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
      
      user.emailOTP = otp;
      user.emailOTPExpiry = otpExpiry;
      await user.save();

      try {
        await sendOTPEmail(email, otp);
      } catch (emailError) {
        console.error('Email sending failed:', emailError);
      }

      const tempToken = jwt.sign(
        { userId: user._id, temp: true, stage: 'emailOTP' },
        process.env.JWT_SECRET,
        { expiresIn: '10m' }
      );
      return res.json({ 
        message: 'Email verification required',
        tempToken,
        requiresEmailOTP: true,
        email: email
      });
    }

    // If TOTP authenticator is enabled, require verification (Stage 3 of 3FA)
    if (user.twoFAEnabled) {
      const tempToken = jwt.sign(
        { userId: user._id, temp: true, stage: '2FA' },
        process.env.JWT_SECRET,
        { expiresIn: '5m' }
      );
      return res.json({ 
        message: '3FA required - TOTP verification needed',
        tempToken,
        requires2FA: true 
      });
    }

    // All checks passed - login successful (3FA complete)
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ message: 'Login successful', token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Setup 3FA - Authenticator App Setup (Stage 3 - TOTP)
router.post('/setup-2fa', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `Authenticator (${user.email})`,
      issuer: 'Authenticator',
      length: 32
    });

    // Generate QR code
    const qrCode = await QRCode.toDataURL(secret.otpauth_url);

    // Generate backup codes
    const backupCodes = generateBackupCodes();

    res.json({
      qrCode,
      secret: secret.base32,
      backupCodes,
      message: 'Scan QR code with your authenticator app'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify and Enable 3FA - Authenticator App (Stage 3)
router.post('/enable-2fa', authenticate, async (req, res) => {
  try {
    const { token, secret, backupCodes } = req.body;

    if (!token || !secret) {
      return res.status(400).json({ error: 'Token and secret are required' });
    }

    // Verify the token
    const isValid = speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: token,
      window: 2
    });

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const user = await User.findById(req.userId);
    user.twoFAEnabled = true;
    user.twoFASecret = secret;
    user.backupCodes = backupCodes;
    await user.save();

    res.json({ message: '3FA enabled successfully (Email OTP + Authenticator App)' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify 3FA - Stage 3 - Authenticator Token during login
router.post('/verify-2fa', async (req, res) => {
  try {
    const { tempToken, token } = req.body;

    if (!tempToken || !token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    if (!decoded.temp) {
      return res.status(401).json({ error: 'Invalid temporary token' });
    }

    const user = await User.findById(decoded.userId);

    // Check if token matches TOTP
    const isValid = speakeasy.totp.verify({
      secret: user.twoFASecret,
      encoding: 'base32',
      token: token,
      window: 2
    });

    if (isValid) {
      const token = jwt.sign(
        { userId: user._id },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      return res.json({ message: '3FA verified - Authentication complete', token });
    }

    // Check backup codes
    const backupIndex = user.backupCodes.indexOf(token);
    if (backupIndex !== -1) {
      user.backupCodes.splice(backupIndex, 1);
      await user.save();

      const token = jwt.sign(
        { userId: user._id },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      return res.json({ message: '3FA verified with backup code - Authentication complete', token });
    }

    res.status(401).json({ error: 'Invalid 3FA authenticator token' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verify Email OTP during login
router.post('/verify-login-otp', async (req, res) => {
  try {
    const { tempToken, otp } = req.body;

    if (!tempToken || !otp) {
      return res.status(400).json({ error: 'Temporary token and OTP are required' });
    }

    const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    if (!decoded.temp || decoded.stage !== 'emailOTP') {
      return res.status(401).json({ error: 'Invalid temporary token' });
    }

    const user = await User.findById(decoded.userId);

    // Check if OTP is expired
    if (!user.emailOTPExpiry || user.emailOTPExpiry < new Date()) {
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Verify OTP
    if (user.emailOTP !== otp) {
      return res.status(401).json({ error: 'Invalid OTP' });
    }

    // Check if 3FA (TOTP) is enabled
    if (user.twoFAEnabled) {
      const newTempToken = jwt.sign(
        { userId: user._id, temp: true, stage: '2FA' },
        process.env.JWT_SECRET,
        { expiresIn: '5m' }
      );
      return res.json({ 
        message: '3FA verification required (Stage 3 - Authenticator App)',
        tempToken: newTempToken,
        requires2FA: true
      });
    }

    // Email verified and no 3FA authenticator - login successful (Stage 2 of 3FA complete)
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ message: 'Email verified and login successful', token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user data
router.get('/user', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    res.json({
      username: user.username,
      email: user.email,
      emailVerified: user.emailVerified,
      twoFAEnabled: user.twoFAEnabled
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Disable 3FA - Authenticator App
router.post('/disable-2fa', authenticate, async (req, res) => {
  try {
    const { password } = req.body;

    const user = await User.findById(req.userId);
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    user.twoFAEnabled = false;
    user.twoFASecret = null;
    user.backupCodes = [];
    await user.save();

    res.json({ message: '2FA disabled successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
