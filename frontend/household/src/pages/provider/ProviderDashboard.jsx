import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { Star, Clock, IndianRupee, CheckCircle, AlertTriangle, User } from 'lucide-react';
import './ProviderDashboard.css';

const ProviderDashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/api/providers/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      new: '#f59e0b',
      under_observation: '#3b82f6',
      verified: '#10b981',
      emergency_eligible: '#059669',
      suspended: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'new': return <User className="text-yellow-500" size={20} />;
      case 'under_observation': return <Clock className="text-blue-500" size={20} />;
      case 'verified': return <CheckCircle className="text-green-500" size={20} />;
      case 'emergency_eligible': return <AlertTriangle className="text-green-600" size={20} />;
      case 'suspended': return <AlertTriangle className="text-red-500" size={20} />;
      default: return <User size={20} />;
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  const { provider, currentJob, totalEarnings, recentJobs } = dashboardData || {};

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="header-content">
          <div className="provider-profile">
            <div className="profile-avatar">
              {provider?.profilePicture ? (
                <img 
                  src={provider.profilePicture} 
                  alt={provider.name}
                  className="profile-img"
                />
              ) : (
                <div className="no-avatar">
                  {provider?.name?.charAt(0)}
                </div>
              )}
              {!provider?.profileVerified && provider?.profilePicture && (
                <div className="verification-status pending">Pending Verification</div>
              )}
              {provider?.profileVerified && (
                <div className="verification-status verified">Verified</div>
              )}
            </div>
            <div className="profile-info">
              <h1>Welcome back, {provider?.name}!</h1>
              <p>{provider?.email}</p>
            </div>
          </div>
          <div className="provider-status">
            <div className="status-badge" style={{ backgroundColor: getStatusColor(provider?.providerStatus) }}>
              {getStatusIcon(provider?.providerStatus)}
              <span>{provider?.providerStatus?.replace('_', ' ').toUpperCase()}</span>
            </div>
            {provider?.emergencyEligible && provider?.profileVerified && (
              <div className="emergency-badge">
                <AlertTriangle size={16} />
                Emergency Eligible
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle className="text-green-500" />
          </div>
          <div className="stat-content">
            <h3>Completed Jobs</h3>
            <div className="stat-value">{provider?.completedJobs || 0}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <Star className="text-yellow-500" />
          </div>
          <div className="stat-content">
            <h3>Average Rating</h3>
            <div className="stat-value">{provider?.averageRating?.toFixed(1) || 'N/A'}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <IndianRupee className="text-green-500" />
          </div>
          <div className="stat-content">
            <h3>Total Earnings</h3>
            <div className="stat-value">₹{totalEarnings || 0}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <Clock className="text-blue-500" />
          </div>
          <div className="stat-content">
            <h3>Status</h3>
            <div className="stat-value small">{provider?.providerStatus?.replace('_', ' ')}</div>
          </div>
        </div>
      </div>

      {provider?.providerStatus === 'new' && (
        <div className="alert alert-info">
          <AlertTriangle size={20} />
          <div>
            <h4>Complete Your Profile</h4>
            <p>Upload KYC documents and complete skill verification to start accepting jobs.</p>
            <a href="/provider/profile" className="btn-primary">Complete Profile</a>
          </div>
        </div>
      )}

      {!provider?.profilePicture && (
        <div className="alert alert-warning">
          <AlertTriangle size={20} />
          <div>
            <h4>Profile Picture Required</h4>
            <p>Please upload a profile picture to complete your registration and access all features.</p>
            <a href="/provider/profile" className="btn-primary">Upload Photo</a>
          </div>
        </div>
      )}

      {provider?.profilePicture && !provider?.profileVerified && (
        <div className="alert alert-info">
          <Clock size={20} />
          <div>
            <h4>Profile Under Review</h4>
            <p>Your profile picture is being reviewed by our admin team. Emergency services will be available once approved.</p>
          </div>
        </div>
      )}

      {provider?.providerStatus === 'under_observation' && (
        <div className="alert alert-warning">
          <Clock size={20} />
          <div>
            <h4>Under Observation Period</h4>
            <p>Complete 3 successful jobs to become verified and eligible for emergency services.</p>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${Math.min((provider?.completedJobs / 3) * 100, 100)}%` }}
              ></div>
            </div>
            <span>{provider?.completedJobs}/3 jobs completed</span>
          </div>
        </div>
      )}

      <div className="dashboard-content">
        {currentJob && (
          <div className="current-job">
            <h2>Current Active Job</h2>
            <div className="job-card active">
              <div className="job-header">
                <h3>{currentJob.serviceCategory?.replace('_', ' ').toUpperCase()}</h3>
                <div className="job-priority">
                  {currentJob.priority === 'critical' && <AlertTriangle className="text-red-500" size={16} />}
                  <span>{currentJob.priority}</span>
                </div>
              </div>
              
              <div className="job-details">
                <p><strong>Customer:</strong> {currentJob.customer?.name}</p>
                <p><strong>Address:</strong> {currentJob.serviceAddress}</p>
                <p><strong>Scheduled:</strong> {new Date(currentJob.scheduledDate).toLocaleDateString()} at {currentJob.timeSlot}</p>
                <p><strong>Status:</strong> {currentJob.status?.replace('_', ' ')}</p>
              </div>
              
              <div className="job-actions">
                {currentJob.status === 'assigned' && (
                  <button className="btn-primary">Start Job</button>
                )}
                {currentJob.status === 'in_progress' && (
                  <button className="btn-success">Complete Job</button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="recent-jobs">
          <div className="section-header">
            <h2>Recent Jobs</h2>
            <a href="/provider/my-jobs" className="view-all">View All</a>
          </div>
          
          {recentJobs?.length === 0 ? (
            <div className="empty-state">
              <p>No jobs yet</p>
              <a href="/provider/jobs" className="btn-primary">Browse Available Jobs</a>
            </div>
          ) : (
            <div className="jobs-list">
              {recentJobs?.map((job) => (
                <div key={job._id} className="job-card">
                  <div className="job-header">
                    <h3>{job.serviceCategory?.replace('_', ' ').toUpperCase()}</h3>
                    <div className="job-status" style={{ backgroundColor: getStatusColor(job.status) }}>
                      {job.status?.replace('_', ' ')}
                    </div>
                  </div>
                  
                  <div className="job-details">
                    <p><strong>Customer:</strong> {job.customer?.name}</p>
                    <p><strong>Date:</strong> {new Date(job.scheduledDate).toLocaleDateString()}</p>
                    <p><strong>Price:</strong> ₹{job.totalPrice}</p>
                  </div>
                  
                  {job.rating && (
                    <div className="job-rating">
                      <Star size={16} fill="currentColor" />
                      <span>{job.rating}/5</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="quick-actions">
          <h2>Quick Actions</h2>
          <div className="action-buttons">
            <a 
              href={provider?.profileVerified ? "/provider/jobs" : "#"} 
              className={`action-btn ${!provider?.profileVerified ? 'disabled' : ''}`}
              onClick={!provider?.profileVerified ? (e) => e.preventDefault() : undefined}
            >
              <Clock size={24} />
              <span>Available Jobs</span>
              {!provider?.profileVerified && <span className="disabled-text">(Profile verification required)</span>}
            </a>
            <a href="/provider/my-jobs" className="action-btn">
              <CheckCircle size={24} />
              <span>My Jobs</span>
            </a>
            <a href="/provider/earnings" className="action-btn">
              <IndianRupee size={24} />
              <span>Earnings</span>
            </a>
            <a href="/provider/profile" className="action-btn">
              <User size={24} />
              <span>Profile</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderDashboard;