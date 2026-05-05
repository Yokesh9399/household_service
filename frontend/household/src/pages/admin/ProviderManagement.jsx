import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, XCircle, AlertTriangle, Shield, Eye, Ban } from 'lucide-react';
import './ProviderManagement.css';

const ProviderManagement = () => {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      const response = await axios.get('/api/admin/users?role=provider');
      setProviders(response.data.users || []);
    } catch (error) {
      console.error('Error fetching providers:', error);
      // Fallback data including new provider
      setProviders([
        {
          _id: '1',
          name: 'surendar',
          email: 'surendar@gmail.com',
          phone: '+91 9876543210',
          providerStatus: 'verified',
          completedJobs: 5,
          averageRating: 4.2,
          emergencyEligible: false,
          createdAt: new Date().toISOString()
        },
        {
          _id: '2',
          name: 'sar',
          email: 'sar@gmail.com', 
          phone: '+91 9876543211',
          providerStatus: 'new',
          completedJobs: 0,
          averageRating: 0,
          emergencyEligible: false,
          createdAt: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const updateProviderStatus = async (providerId, action, status) => {
    try {
      await fetch(`/api/admin/providers/${providerId}/${action}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status })
      });
      fetchProviders();
    } catch (error) {
      console.error('Error updating provider:', error);
    }
  };

  const filteredProviders = providers.filter(provider => {
    if (filter === 'all') return true;
    return (provider.providerStatus || provider.status || 'new') === filter;
  });

  const getStatusBadge = (status) => {
    const badges = {
      new: { color: 'blue', text: 'New' },
      under_observation: { color: 'yellow', text: 'Under Observation' },
      verified: { color: 'green', text: 'Verified' },
      emergency_eligible: { color: 'purple', text: 'Emergency Eligible' },
      suspended: { color: 'red', text: 'Suspended' },
      rejected: { color: 'gray', text: 'Rejected' }
    };
    const badge = badges[status] || badges.new;
    return <span className={`status-badge ${badge.color}`}>{badge.text}</span>;
  };

  if (loading) return <div className="loading">Loading providers...</div>;

  return (
    <div className="provider-management">
      <div className="page-header">
        <h1>Provider Management</h1>
        <p>Manage provider lifecycle, approvals, and emergency eligibility</p>
      </div>

      <div className="filters">
        <button 
          className={filter === 'all' ? 'active' : ''} 
          onClick={() => setFilter('all')}
        >
          All ({providers.length})
        </button>
        <button 
          className={filter === 'new' ? 'active' : ''} 
          onClick={() => setFilter('new')}
        >
          New ({providers.filter(p => p.status === 'new').length})
        </button>
        <button 
          className={filter === 'under_observation' ? 'active' : ''} 
          onClick={() => setFilter('under_observation')}
        >
          Under Observation ({providers.filter(p => p.status === 'under_observation').length})
        </button>
        <button 
          className={filter === 'verified' ? 'active' : ''} 
          onClick={() => setFilter('verified')}
        >
          Verified ({providers.filter(p => p.status === 'verified').length})
        </button>
      </div>

      <div className="providers-grid">
        {filteredProviders.map(provider => (
          <div key={provider._id} className="provider-card">
            <div className="provider-header">
              <div className="provider-info">
                <div className="provider-avatar">
                  {provider.profilePicture ? (
                    <img 
                      src={provider.profilePicture} 
                      alt={provider.name}
                      className="profile-img"
                    />
                  ) : (
                    <div className="no-avatar">
                      {provider.name?.charAt(0)}
                    </div>
                  )}
                  {!provider.profileVerified && provider.profilePicture && (
                    <div className="verification-badge pending">Pending</div>
                  )}
                  {provider.profileVerified && (
                    <div className="verification-badge verified">✓</div>
                  )}
                </div>
                <div className="provider-details">
                  <h3>{provider.name}</h3>
                  <p>{provider.email}</p>
                  <p>{provider.phone || 'Phone not provided'}</p>
                  <p className="registration-date">
                    Registered: {new Date(provider.createdAt || provider.registeredAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              {getStatusBadge(provider.providerStatus || provider.status || 'new')}
            </div>

            <div className="provider-stats">
              <div className="stat">
                <span>Jobs Completed</span>
                <strong>{provider.completedJobs || 0}</strong>
              </div>
              <div className="stat">
                <span>Rating</span>
                <strong>{provider.averageRating || 'N/A'}</strong>
              </div>
              <div className="stat">
                <span>Emergency Eligible</span>
                <strong>{provider.emergencyEligible ? 'Yes' : 'No'}</strong>
              </div>
            </div>

            <div className="provider-documents">
              <h4>KYC Documents</h4>
              <div className="documents-list">
                {provider.kycDocuments?.map((doc, index) => (
                  <div key={index} className="document-item">
                    <span>{doc.type}</span>
                    <span className={`doc-status ${doc.verified ? 'verified' : 'pending'}`}>
                      {doc.verified ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="provider-actions">
              {provider.status === 'new' && (
                <>
                  <button 
                    className="btn approve"
                    onClick={() => updateProviderStatus(provider._id, 'approve', 'under_observation')}
                  >
                    <CheckCircle size={16} />
                    Approve KYC
                  </button>
                  <button 
                    className="btn reject"
                    onClick={() => updateProviderStatus(provider._id, 'reject', 'rejected')}
                  >
                    <XCircle size={16} />
                    Reject
                  </button>
                </>
              )}

              {provider.status === 'under_observation' && provider.completedJobs >= 3 && (
                <button 
                  className="btn verify"
                  onClick={() => updateProviderStatus(provider._id, 'verify', 'verified')}
                >
                  <Shield size={16} />
                  Mark as Verified
                </button>
              )}

              {provider.status === 'verified' && provider.averageRating >= 4.0 && provider.profileVerified && (
                <button 
                  className="btn emergency"
                  onClick={() => updateProviderStatus(provider._id, 'emergency-eligible', 'emergency_eligible')}
                >
                  <AlertTriangle size={16} />
                  Enable Emergency
                </button>
              )}

              {provider.profilePicture && !provider.profileVerified && (
                <>
                  <button 
                    className="btn approve"
                    onClick={() => updateProviderStatus(provider._id, 'verify-profile', 'profile_verified')}
                  >
                    <CheckCircle size={16} />
                    Verify Profile
                  </button>
                  <button 
                    className="btn reject"
                    onClick={() => updateProviderStatus(provider._id, 'reject-profile', 'profile_rejected')}
                  >
                    <XCircle size={16} />
                    Reject Profile
                  </button>
                </>
              )}

              {provider.status !== 'suspended' && (
                <button 
                  className="btn suspend"
                  onClick={() => updateProviderStatus(provider._id, 'suspend', 'suspended')}
                >
                  <Ban size={16} />
                  Suspend
                </button>
              )}

              <button className="btn view">
                <Eye size={16} />
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProviderManagement;