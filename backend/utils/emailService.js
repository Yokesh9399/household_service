const nodemailer = require('nodemailer');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

/**
 * Send OTP email to user
 */
const sendOTPEmail = async (toEmail, otp, purpose = 'verification') => {
  // In development without email credentials, just log OTP
  if (
    process.env.NODE_ENV !== 'production' &&
    (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your_email@gmail.com')
  ) {
    console.log(`[DEV MODE] OTP for ${toEmail}: ${otp}`);
    return { success: true, dev: true };
  }

  const transporter = createTransporter();

  const subjectMap = {
    verification: 'Email Verification — Household Service',
    login: 'Login OTP — Household Service',
    'forgot-password': 'Password Reset OTP — Household Service'
  };

  const headingMap = {
    verification: 'Verify your email address',
    login: 'Your login OTP',
    'forgot-password': 'Reset your password'
  };

  const bodyMap = {
    verification: 'Use the OTP below to verify your email and complete registration.',
    login: 'Use the OTP below to log in to your Household Service account.',
    'forgot-password': 'Use the OTP below to reset your Household Service password. This OTP is valid for <strong>10 minutes</strong>.'
  };

  const htmlContent = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subjectMap[purpose] || 'OTP — Household Service'}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f6f9;font-family:'Segoe UI',Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:40px 0;">
      <tr>
        <td align="center">
          <table width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
            <!-- Header -->
            <tr>
              <td style="background:linear-gradient(135deg,#6366f1,#4f46e5);padding:32px 40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">🏠 Household Service</h1>
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td style="padding:40px;">
                <h2 style="margin:0 0 8px;color:#1e1b4b;font-size:20px;">${headingMap[purpose] || 'Your OTP'}</h2>
                <p style="margin:0 0 28px;color:#6b7280;font-size:15px;line-height:1.6;">${bodyMap[purpose] || 'Use the OTP below.'}</p>
                
                <!-- OTP Box -->
                <div style="background:#f0f0ff;border:2px dashed #6366f1;border-radius:10px;padding:24px;text-align:center;margin-bottom:28px;">
                  <p style="margin:0 0 6px;font-size:13px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;">Your OTP</p>
                  <p style="margin:0;font-size:40px;font-weight:800;letter-spacing:12px;color:#4f46e5;">${otp}</p>
                </div>

                <p style="margin:0;color:#9ca3af;font-size:13px;text-align:center;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td style="background:#f9fafb;padding:20px 40px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0;color:#9ca3af;font-size:12px;">© 2026 Household Service. All rights reserved.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || '"Household Service" <noreply@household.com>',
    to: toEmail,
    subject: subjectMap[purpose] || 'OTP — Household Service',
    html: htmlContent,
    text: `Your OTP is: ${otp}. It expires in 10 minutes.`
  });

  console.log(`OTP email sent to ${toEmail}: ${info.messageId}`);
  return { success: true, messageId: info.messageId };
};

module.exports = { sendOTPEmail };
