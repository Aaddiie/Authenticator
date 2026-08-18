const nodemailer = require('nodemailer');

// Configure your email service
const transporter = nodemailer.createTransport({
  service: 'gmail', // or your email service
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send OTP email
async function sendOTPEmail(email, otp) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: '🔐 Your Email Verification OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0;">Email Verification</h1>
        </div>
        <div style="padding: 30px; background: #f9f9f9; border-radius: 0 0 8px 8px;">
          <p style="font-size: 16px; color: #333;">Hello,</p>
          <p style="font-size: 14px; color: #666;">Your One-Time Password (OTP) for email verification is:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <div style="background: white; padding: 20px; border-radius: 8px; border: 2px solid #667eea;">
              <code style="font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 5px;">${otp}</code>
            </div>
          </div>
          
          <p style="font-size: 12px; color: #999;">⏰ This OTP is valid for 10 minutes only.</p>
          <p style="font-size: 12px; color: #999;">🔒 Never share this OTP with anyone.</p>
          
          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="font-size: 12px; color: #999; text-align: center;">
            If you didn't request this email, please ignore it.
          </p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
}

// send a reset OTP email (subject/content customized)
async function sendResetEmail(email, otp) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: email,
    subject: '🔐 Password Reset OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #ff6b6b; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0;">Password Reset Request</h1>
        </div>
        <div style="padding: 30px; background: #f9f9f9; border-radius: 0 0 8px 8px;">
          <p style="font-size: 16px; color: #333;">Hello,</p>
          <p style="font-size: 14px; color: #666;">Your One-Time Password (OTP) to reset your password is:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <div style="background: white; padding: 20px; border-radius: 8px; border: 2px solid #ff6b6b;">
              <code style="font-size: 32px; font-weight: bold; color: #ff6b6b; letter-spacing: 5px;">${otp}</code>
            </div>
          </div>
          
          <p style="font-size: 12px; color: #999;">⏰ This OTP is valid for 10 minutes only.</p>
          <p style="font-size: 12px; color: #999;">🔒 Never share this OTP with anyone.</p>
          
          <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
          <p style="font-size: 12px; color: #999; text-align: center;">
            If you didn't request a password reset, please ignore this email.
          </p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error sending reset email:', error);
    throw error;
  }
}

module.exports = {
  generateOTP,
  sendOTPEmail,
  sendResetEmail
};
