import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import './Auth.css';

const STEPS = {
  EMAIL: 'email',
  OTP: 'otp',
  PASSWORD: 'password',
  SUCCESS: 'success'
};

const ForgotPassword = () => {
  const [step, setStep] = useState(STEPS.EMAIL);
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ── Step 1: Send OTP to email ─────────────────────────────────────────────
  const handleSendOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/auth/forgot-password', { email });
      if (res.data.userId) setUserId(res.data.userId);
      setStep(STEPS.OTP);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Verify OTP ────────────────────────────────────────────────────
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/auth/verify-reset-otp', { userId, otp });
      setResetToken(res.data.resetToken);
      setStep(STEPS.PASSWORD);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: Set new password ──────────────────────────────────────────────
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await axios.post('/api/auth/reset-password', { resetToken, newPassword });
      setStep(STEPS.SUCCESS);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = ['Enter Email', 'Verify OTP', 'New Password'];
  const currentStepIndex = [STEPS.EMAIL, STEPS.OTP, STEPS.PASSWORD].indexOf(step);

  return (
    <div style={{
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #f8fafc 100%)',
      padding: '20px'
    }}>
      <div className="auth-card" style={{ maxWidth: '460px', width: '100%', margin: '0 auto' }}>
        {/* Logo */}
        <div className="auth-logo">
          <span className="logo-icon">🏠</span>
          <h1>Household Service</h1>
        </div>

        {step !== STEPS.SUCCESS && (
          <>
            <h2 className="auth-title">Forgot Password</h2>
            <p className="auth-subtitle">Reset your password in 3 easy steps</p>

            {/* Step Progress Bar */}
            <div className="step-progress" style={{ marginBottom: '24px' }}>
              {stepLabels.map((label, idx) => (
                <div key={idx} className="step-item">
                  <div
                    className="step-circle"
                    style={{
                      background: idx <= currentStepIndex ? '#3b82f6' : '#e2e8f0',
                      color: idx <= currentStepIndex ? '#fff' : '#9ca3af',
                      border: idx === currentStepIndex ? '2px solid #2563eb' : '2px solid transparent'
                    }}
                  >
                    {idx < currentStepIndex ? '✓' : idx + 1}
                  </div>
                  <span className="step-label" style={{ color: idx <= currentStepIndex ? '#3b82f6' : '#9ca3af' }}>
                    {label}
                  </span>
                  {idx < stepLabels.length - 1 && (
                    <div className="step-line" style={{ background: idx < currentStepIndex ? '#3b82f6' : '#e2e8f0' }} />
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── Step 1: Email ──────────────────────────────────────────────── */}
        {step === STEPS.EMAIL && (
          <form onSubmit={handleSendOTP} className="auth-form">
            <div className="form-group">
              <label>Registered Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoFocus
              />
            </div>
            {error && <div className="auth-error">{error}</div>}
            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? 'Sending OTP…' : 'Send OTP →'}
            </button>
            <p className="auth-link">
              Remember your password? <Link to="/login">Log in</Link>
            </p>
          </form>
        )}

        {/* ── Step 2: OTP ────────────────────────────────────────────────── */}
        {step === STEPS.OTP && (
          <form onSubmit={handleVerifyOTP} className="auth-form">
            <div className="info-box">
              📧 We sent a 6-digit OTP to <strong>{email}</strong>
            </div>
            <div className="form-group">
              <label>Enter OTP</label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                maxLength={6}
                required
                autoFocus
                style={{ letterSpacing: '8px', fontSize: '24px', textAlign: 'center', fontWeight: '700' }}
              />
            </div>
            {error && <div className="auth-error">{error}</div>}
            <button type="submit" className="btn-auth" disabled={loading || otp.length < 6}>
              {loading ? 'Verifying…' : 'Verify OTP →'}
            </button>
            <button type="button" className="btn-link" onClick={() => { setStep(STEPS.EMAIL); setOtp(''); setError(''); }}>
              ← Change email
            </button>
          </form>
        )}

        {/* ── Step 3: New Password ───────────────────────────────────────── */}
        {step === STEPS.PASSWORD && (
          <form onSubmit={handleResetPassword} className="auth-form">
            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
            </div>
            {error && <div className="auth-error">{error}</div>}
            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? 'Resetting…' : 'Reset Password →'}
            </button>
          </form>
        )}

        {/* ── Success ────────────────────────────────────────────────────── */}
        {step === STEPS.SUCCESS && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{ fontSize: '56px', marginBottom: '16px' }}>✅</div>
            <h2 style={{ color: '#1e293b', marginBottom: '8px' }}>Password Reset!</h2>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>
              Your password has been updated successfully.
            </p>
            <Link to="/login" className="btn-auth" style={{ textDecoration: 'none', display: 'inline-block' }}>
              Go to Login →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
