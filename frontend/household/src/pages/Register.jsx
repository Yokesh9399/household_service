import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Camera, X } from 'lucide-react';
import axios from 'axios';
import './Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    role: 'customer',
    name: '',
    phone: '',
    address: ''
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePreview, setProfilePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Profile picture must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file');
        return;
      }
      setProfilePicture(file);
      const reader = new FileReader();
      reader.onloadend = () => setProfilePreview(reader.result);
      reader.readAsDataURL(file);
      setError('');
    }
  };

  const removeProfilePicture = () => {
    setProfilePicture(null);
    setProfilePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.role === 'provider' && !profilePicture) {
      setError('Profile picture is required for service providers');
      setLoading(false);
      return;
    }

    try {
      const { confirmPassword, ...registerData } = formData;
      
      // First register the user with JSON data
      const response = await register(registerData);
      
      // If there's a profile picture and registration was successful, upload it separately
      if (profilePicture && response.userId) {
        const formDataToSend = new FormData();
        formDataToSend.append('profilePicture', profilePicture);
        formDataToSend.append('userId', response.userId);
        
        try {
          await axios.post('/api/auth/upload-profile', formDataToSend, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        } catch (uploadError) {
          console.warn('Profile picture upload failed:', uploadError);
        }
      }
      navigate('/login', { 
        state: { message: 'Registration successful! Please check your email for OTP.' }
      });
    } catch (error) {
      setError(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-left">
        <div className="auth-hero">
          <h1>Join Us Today</h1>
          <p>Start booking professional household services</p>
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <h2>Register</h2>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              required
            >
              <option value="customer">Customer</option>
              <option value="provider">Service Provider</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          
          <div className="form-group">
            <input
              type="text"
              placeholder="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          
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
              type="tel"
              placeholder="Phone Number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <input
              type="text"
              placeholder="Address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              required
            />
          </div>
          
          {formData.role === 'provider' && (
            <div className="form-group">
              <label>Profile Picture *</label>
              <div className="profile-upload">
                {profilePreview ? (
                  <div className="profile-preview">
                    <img src={profilePreview} alt="Profile preview" />
                    <button 
                      type="button" 
                      className="remove-btn"
                      onClick={removeProfilePicture}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <label className="upload-area">
                    <Camera size={32} />
                    <span>Upload Profile Picture</span>
                    <small>JPG, PNG up to 5MB</small>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureChange}
                      hidden
                    />
                  </label>
                )}
              </div>
            </div>
          )}
          
          <div className="form-group">
            <input
              type="password"
              placeholder="Password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <input
              type="password"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
              required
            />
          </div>
          
          {error && <div className="error">{error}</div>}
          
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
        
        <p>
          Already have an account? <Link to="/login">Login here</Link>
        </p>
        </div>
      </div>
    </div>
  );
};

export default Register;