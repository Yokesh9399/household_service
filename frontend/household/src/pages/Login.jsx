import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import './Auth.css';

const Login = () => {
  const locationState = window.history.state?.usr;
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [otpData, setOtpData] = useState({
    otp: localStorage.getItem('pending_otp') || '',
    userId: localStorage.getItem('pending_userId') || ''
  });
  const [showOTP, setShowOTP] = useState(!!(locationState?.requiresOTP || localStorage.getItem('pending_userId')));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login, verifyOTP } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await login(formData.email, formData.password);
      
      if (result.requiresOTP) {
        localStorage.setItem('pending_otp', result.otp);
        localStorage.setItem('pending_userId', result.userId);
        setOtpData({ otp: result.otp, userId: result.userId });
        setShowOTP(true);
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleOTPVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await verifyOTP(otpData.userId, otpData.otp);
      localStorage.removeItem('pending_otp');
      localStorage.removeItem('pending_userId');
      navigate('/dashboard');
    } catch (error) {
      setError(error.response?.data?.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  if (showOTP) {
    return (
      <div className="auth-container">
        <div className="auth-left">
          <div className="auth-hero">
            <h1>Welcome Back!</h1>
            <p>Verify your identity to continue</p>
          </div>
        </div>
        <div className="auth-right">
          <div className="auth-card">
            <h2>Verify OTP</h2>
            <p style={{ color: '#6b7280', marginBottom: '20px' }}>
              🔑 Your OTP is pre-filled below (stored in localStorage)
            </p>
            
            <form onSubmit={handleOTPVerify}>
              <div className="form-group">
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otpData.otp}
                  onChange={(e) => setOtpData({ ...otpData, otp: e.target.value.replace(/\D/g,'').slice(0,6) })}
                  maxLength={6}
                  required
                  autoFocus
                  style={{ letterSpacing: '6px', fontSize: '22px', textAlign: 'center', fontWeight: '700' }}
                />
              </div>
              
              {error && <div className="error">{error}</div>}
              
              <button type="submit" disabled={loading || otpData.otp.length < 6} className="btn-primary">
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
              <button type="button" style={{ marginTop: '10px', background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: '14px', width: '100%' }} onClick={() => { setShowOTP(false); setError(''); }}>
                ← Back to Login
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-hero">
          <h1>Household Services</h1>
          <p>Professional home services at your fingertips</p>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <h2>Login</h2>
          
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <input
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
            
            <div className="form-group">
              <input
                type="password"
                placeholder="Password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </div>
            
            {error && <div className="error">{error}</div>}
            
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <div style={{ textAlign: 'right', marginTop: '8px' }}>
              <Link to="/forgot-password" style={{ fontSize: '13px', color: '#3b82f6', textDecoration: 'none' }}>
                Forgot password?
              </Link>
            </div>
          </form>
          
          <p>
            Don't have an account? <Link to="/register">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;