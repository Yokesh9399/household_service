const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET, auth } = require('../middleware/auth');
const { addDebugOTP } = require('./debug');
const { sendOTPEmail } = require('../utils/emailService');

const router = express.Router();

// Generate a random 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// ─── Register ────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { email, password, role, name, phone, address } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const otp = generateOTP();
    const user = new User({
      email,
      password,
      role,
      name,
      phone,
      address,
      otp,
      otpExpiry: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
    });

    await user.save();

    // Send OTP via email; fall back to debug dashboard in dev mode
    const emailResult = await sendOTPEmail(email, otp, 'verification');
    if (emailResult.dev) {
      addDebugOTP(email, otp);
    }

    res.status(201).json({
      message: 'User registered. Please check your email for the OTP.',
      userId: user._id
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Verify OTP ───────────────────────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
  try {
    const { userId, otp } = req.body;

    const user = await User.findById(userId);
    if (!user || user.otp !== otp || user.otpExpiry < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Login ────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    const isPasswordHashed = /^\$2[aby]\$/.test(user?.password || '');
    const passwordValid = user
      ? (isPasswordHashed ? await user.comparePassword(password) : user.password === password)
      : false;

    if (!user || !passwordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // One-time migration path for accounts created before hashing fix.
    if (!isPasswordHashed) {
      user.password = password;
      user._originalPassword = '__force_rehash__';
      await user.save();
    }

    if (user.isBlocked) {
      return res.status(403).json({ message: 'Account is blocked' });
    }

    if (!user.isVerified) {
      const otp = generateOTP();
      user.otp = otp;
      user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();

      const emailResult = await sendOTPEmail(email, otp, 'login');
      if (emailResult.dev) {
        addDebugOTP(email, otp);
      }

      return res.status(200).json({
        message: 'Please check your email for the OTP to verify your account.',
        userId: user._id,
        requiresOTP: true
      });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
        providerStatus: user.providerStatus,
        emergencyEligible: user.emergencyEligible
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Get Current User ─────────────────────────────────────────────────────────
router.get('/me', auth, async (req, res) => {
  res.json({
    id: req.user._id,
    email: req.user.email,
    role: req.user.role,
    name: req.user.name,
    phone: req.user.phone,
    address: req.user.address,
    providerStatus: req.user.providerStatus,
    emergencyEligible: req.user.emergencyEligible,
    completedJobs: req.user.completedJobs,
    averageRating: req.user.averageRating
  });
});

// ─── Forgot Password ──────────────────────────────────────────────────────────
// Step 1: User enters email → we send OTP
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email });

    // Always respond success to prevent email enumeration attacks
    if (!user) {
      return res.json({
        message: 'If an account with that email exists, you will receive an OTP shortly.'
      });
    }

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();

    const emailResult = await sendOTPEmail(email, otp, 'forgot-password');
    if (emailResult.dev) {
      addDebugOTP(email, otp);
    }

    res.json({
      message: 'If an account with that email exists, you will receive an OTP shortly.',
      userId: user._id // needed by frontend for the next step
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Verify Reset OTP ─────────────────────────────────────────────────────────
// Step 2: User submits OTP → we verify and return a short-lived reset token
router.post('/verify-reset-otp', async (req, res) => {
  try {
    const { userId, otp } = req.body;

    const user = await User.findById(userId);
    if (!user || user.otp !== otp || user.otpExpiry < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Issue a short-lived token just for the reset step (5 minutes)
    const resetToken = jwt.sign(
      { userId: user._id, purpose: 'password_reset' },
      JWT_SECRET,
      { expiresIn: '5m' }
    );

    // Clear OTP so it cannot be replayed
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    res.json({ message: 'OTP verified', resetToken });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Reset Password ───────────────────────────────────────────────────────────
// Step 3: User submits new password with the reset token
router.post('/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({ message: 'Reset token and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    let decoded;
    try {
      decoded = jwt.verify(resetToken, JWT_SECRET);
    } catch {
      return res.status(400).json({ message: 'Reset token is invalid or has expired' });
    }

    if (decoded.purpose !== 'password_reset') {
      return res.status(400).json({ message: 'Invalid reset token' });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.password = newPassword; // bcrypt pre-save hook will hash it
    user.isVerified = true;       // ensure account stays verified
    await user.save();

    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;