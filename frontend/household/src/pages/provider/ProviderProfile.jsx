import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { User, Upload, CheckCircle, Clock, AlertTriangle, Star, Camera, Shield, Award, MapPin, Phone, Mail } from 'lucide-react';
import './ProviderProfile.css';

const ProviderProfile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    skills: []
  });
  const [kycDocuments, setKycDocuments] = useState([]);
  const [newSkill, setNewSkill] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);

  const availableSkills = [
    'plumbing', 'electrical', 'cleaning', 'carpentry', 'painting', 'appliance_repair'
  ];

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        skills: user.skills || []
      });
    }
  }, [user]);

  const updateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.patch('/api/users/profile', profile);
      setMessage('Profile updated successfully!');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const addSkill = () => {
    if (newSkill && !profile.skills.includes(newSkill)) {
      setProfile({
        ...profile,
        skills: [...profile.skills, newSkill]
      });
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove) => {
    setProfile({
      ...profile,
      skills: profile.skills.filter(skill => skill !== skillToRemove)
    });
  };

  const updateSkills = async () => {
    setLoading(true);
    try {
      await axios.patch('/api/providers/skills', { skills: profile.skills });
      setMessage('Skills updated successfully!');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to update skills');
    } finally {
      setLoading(false);
    }
  };

  const uploadKYC = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const documents = kycDocuments.map(doc => ({
        type: doc.type,
        url: doc.url || 'sample-document-url'
      }));
      
      await axios.post('/api/providers/kyc', { documents });
      setMessage('KYC documents uploaded successfully!');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to upload KYC documents');
    } finally {
      setLoading(false);
    }
  };

  const addKYCDocument = () => {
    setKycDocuments([
      ...kycDocuments,
      { type: '', url: '', file: null }
    ]);
  };

  const updateKYCDocument = (index, field, value) => {
    const updated = [...kycDocuments];
    updated[index][field] = value;
    setKycDocuments(updated);
  };

  const removeKYCDocument = (index) => {
    setKycDocuments(kycDocuments.filter((_, i) => i !== index));
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePicture(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicturePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadProfilePicture = async () => {
    if (!profilePicture) return;
    
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('profilePicture', profilePicture);
      
      const response = await axios.post('/api/users/profile-picture', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      console.log('Upload response:', response.data);
      setMessage('Profile picture updated successfully!');
      setProfilePicture(null);
      setProfilePicturePreview(null);
      
      // Refresh the page to show updated profile picture
      window.location.reload();
    } catch (error) {
      console.error('Upload error:', error);
      setMessage(error.response?.data?.message || 'Failed to upload profile picture');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="provider-content">
      <div className="profile-container">
        {/* Enhanced Profile Header Section */}
        <div className="profile-header">
          <div className="profile-avatar-container">
            <div className="profile-avatar">
              {profilePicturePreview || user?.profilePicture ? (
                <img src={profilePicturePreview || user.profilePicture} alt="Profile" className="avatar-img" />
              ) : (
                <span className="avatar-text">{user?.name?.charAt(0) || 'U'}</span>
              )}
            </div>
            <label className="avatar-upload-btn" htmlFor="profile-picture-input">
              <Camera size={16} />
              <input
                id="profile-picture-input"
                type="file"
                accept="image/*"
                onChange={handleProfilePictureChange}
                style={{ display: 'none' }}
              />
            </label>
          </div>
          <div className="profile-info">
            <div className="profile-name">{user?.name}</div>
            <div className="profile-details">
              <div className="detail-item">
                <Mail size={16} />
                <span>{user?.email}</span>
              </div>
              <div className="detail-item">
                <Phone size={16} />
                <span>{user?.phone || 'Not provided'}</span>
              </div>
              <div className="detail-item">
                <MapPin size={16} />
                <span>{user?.address || 'Not provided'}</span>
              </div>
            </div>
          </div>
          
          <div className="stats-row">
            <div className="stat-badge">
              <div className="stat-icon">
                <CheckCircle className="text-green-500" />
              </div>
              <div className="stat-content">
                <div className="label">Completed Jobs</div>
                <div className="value">{user?.completedJobs || 0}</div>
              </div>
            </div>
            <div className="stat-badge">
              <div className="stat-icon">
                <Star className="text-yellow-500" />
              </div>
              <div className="stat-content">
                <div className="label">Average Rating</div>
                <div className="value">{user?.averageRating?.toFixed(1) || 'N/A'}</div>
              </div>
            </div>
            <div className="stat-badge">
              <div className="stat-icon">
                <Shield className={user?.emergencyEligible ? 'text-green-500' : 'text-gray-400'} />
              </div>
              <div className="stat-content">
                <div className="label">Emergency Eligible</div>
                <div className="value">{user?.emergencyEligible ? 'Yes' : 'No'}</div>
              </div>
            </div>
            <div className="stat-badge">
              <div className="stat-icon">
                <Award className="text-blue-500" />
              </div>
              <div className="stat-content">
                <div className="label">Status</div>
                <div className={`status-badge status-${user?.providerStatus || 'new'}`}>
                  {user?.providerStatus?.replace('_', ' ').toUpperCase() || 'NEW'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Verification Alerts */}
        {user?.providerStatus === 'new' && (
          <div className="verification-alert alert-warning">
            <AlertTriangle className="alert-icon" />
            <div className="alert-content">
              <h4>Complete Your Verification</h4>
              <p>Upload KYC documents and complete your profile to start accepting jobs.</p>
              <div className="progress-steps">
                <div className="step completed">
                  <CheckCircle size={16} />
                  <span>Account Created</span>
                </div>
                <div className="step">
                  <Clock size={16} />
                  <span>Upload Documents</span>
                </div>
                <div className="step">
                  <Shield size={16} />
                  <span>Admin Approval</span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {user?.providerStatus === 'under_observation' && (
          <div className="verification-alert alert-info">
            <Clock className="alert-icon" />
            <div className="alert-content">
              <h4>Under Observation Period</h4>
              <p>Complete 3 successful jobs to become verified and eligible for emergency services.</p>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${Math.min((user?.completedJobs / 3) * 100, 100)}%` }}></div>
              </div>
              <span className="progress-text">{user?.completedJobs || 0}/3 jobs completed</span>
            </div>
          </div>
        )}

        {/* Profile Picture Section */}
        {profilePicturePreview && (
          <div className="section-card">
            <h2 className="section-title">Profile Picture</h2>
            <div className="profile-picture-upload">
              <div className="picture-preview">
                <img src={profilePicturePreview} alt="Preview" className="preview-img" />
              </div>
              <div className="upload-actions">
                <button
                  onClick={uploadProfilePicture}
                  disabled={loading}
                  className="primary-btn"
                >
                  <Upload size={16} />
                  {loading ? 'Uploading...' : 'Save Profile Picture'}
                </button>
                <button
                  onClick={() => {
                    setProfilePicture(null);
                    setProfilePicturePreview(null);
                  }}
                  className="secondary-btn"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Personal Information Section */}
        <div className="section-card">
          <h2 className="section-title">Personal Information</h2>
          <form onSubmit={updateProfile}>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={profile.email}
                  disabled
                />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Address</label>
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" disabled={loading} className="primary-btn">
                <User size={16} />
                {loading ? 'Updating...' : 'Update Profile'}
              </button>
            </div>
          </form>
        </div>

        {/* Skills & Services Section */}
        <div className="section-card">
          <h2 className="section-title">Skills & Services</h2>
          <div className="skills-container">
            <div className="skills-grid">
              <div className="form-group">
                <label>Add New Skill</label>
                <select
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                >
                  <option value="">Select a skill</option>
                  {availableSkills
                    .filter(skill => !profile.skills.includes(skill))
                    .map(skill => (
                      <option key={skill} value={skill}>
                        {skill.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                </select>
              </div>
              <button
                onClick={addSkill}
                disabled={!newSkill}
                className="secondary-btn"
              >
                Add Skill
              </button>
            </div>
            
            {profile.skills.length > 0 && (
              <div className="skill-tags">
                {profile.skills.map((skill, index) => (
                  <div key={index} className="skill-tag">
                    <span>{skill.replace('_', ' ').toUpperCase()}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      className="remove-skill"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <div className="form-actions">
              <button
                onClick={updateSkills}
                disabled={loading}
                className="primary-btn"
              >
                <Award size={16} />
                {loading ? 'Updating...' : 'Save Skills'}
              </button>
            </div>
          </div>
        </div>

        {/* KYC Documents Section */}
        <div className="section-card">
          <h2 className="section-title">KYC Documents</h2>
          <form onSubmit={uploadKYC}>
            {kycDocuments.map((doc, index) => (
              <div key={index} className="kyc-grid">
                <div className="form-group">
                  <label>Document Type</label>
                  <select
                    value={doc.type}
                    onChange={(e) => updateKYCDocument(index, 'type', e.target.value)}
                    required
                  >
                    <option value="">Select document type</option>
                    <option value="id_card">ID Card</option>
                    <option value="license">Professional License</option>
                    <option value="certificate">Certificate</option>
                    <option value="insurance">Insurance Document</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Document File</label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => updateKYCDocument(index, 'file', e.target.files[0])}
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeKYCDocument(index)}
                  className="secondary-btn"
                >
                  Remove
                </button>
              </div>
            ))}
            
            <div className="kyc-actions">
              <button
                type="button"
                onClick={addKYCDocument}
                className="secondary-btn"
              >
                Add Document
              </button>
              
              {kycDocuments.length > 0 && (
                <button
                  type="submit"
                  disabled={loading}
                  className="primary-btn"
                >
                  <Upload size={16} />
                  {loading ? 'Uploading...' : 'Upload KYC Documents'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('success') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}
    </div>
  );
};

export default ProviderProfile;