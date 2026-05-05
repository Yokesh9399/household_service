import React, { useState, useEffect } from 'react';
import { MessageSquare, AlertCircle, CheckCircle, Clock, User, FileText } from 'lucide-react';
import './DisputeResolution.css';

const DisputeResolution = () => {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedDispute, setSelectedDispute] = useState(null);

  useEffect(() => {
    fetchDisputes();
  }, []);

  const fetchDisputes = async () => {
    try {
      const response = await fetch('/api/admin/disputes', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setDisputes(data);
    } catch (error) {
      console.error('Error fetching disputes:', error);
    } finally {
      setLoading(false);
    }
  };

  const resolveDispute = async (disputeId, resolution, refundAmount = 0) => {
    try {
      await fetch(`/api/admin/disputes/${disputeId}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ resolution, refundAmount })
      });
      fetchDisputes();
      setSelectedDispute(null);
    } catch (error) {
      console.error('Error resolving dispute:', error);
    }
  };

  const addNote = async (disputeId, note) => {
    try {
      await fetch(`/api/admin/disputes/${disputeId}/note`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ note })
      });
      fetchDisputes();
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  const filteredDisputes = disputes.filter(dispute => {
    if (filter === 'all') return true;
    return dispute.status === filter;
  });

  const getStatusIcon = (status) => {
    const icons = {
      open: <AlertCircle className="status-icon open" />,
      investigating: <Clock className="status-icon investigating" />,
      resolved: <CheckCircle className="status-icon resolved" />
    };
    return icons[status] || icons.open;
  };

  const getSeverityBadge = (severity) => {
    const badges = {
      low: { color: 'green', text: 'Low' },
      medium: { color: 'orange', text: 'Medium' },
      high: { color: 'red', text: 'High' },
      critical: { color: 'purple', text: 'Critical' }
    };
    const badge = badges[severity] || badges.low;
    return <span className={`severity-badge ${badge.color}`}>{badge.text}</span>;
  };

  if (loading) return <div className="loading">Loading disputes...</div>;

  return (
    <div className="dispute-resolution">
      <div className="page-header">
        <h1>Dispute Resolution</h1>
        <p>Manage customer complaints, provider issues, and platform disputes</p>
      </div>

      <div className="dispute-stats">
        <div className="stat-card">
          <h3>Total Disputes</h3>
          <div className="stat-number">{disputes.length}</div>
        </div>
        <div className="stat-card open">
          <h3>Open Cases</h3>
          <div className="stat-number">{disputes.filter(d => d.status === 'open').length}</div>
        </div>
        <div className="stat-card investigating">
          <h3>Under Investigation</h3>
          <div className="stat-number">{disputes.filter(d => d.status === 'investigating').length}</div>
        </div>
        <div className="stat-card resolved">
          <h3>Resolved</h3>
          <div className="stat-number">{disputes.filter(d => d.status === 'resolved').length}</div>
        </div>
      </div>

      <div className="filters">
        <button 
          className={filter === 'all' ? 'active' : ''} 
          onClick={() => setFilter('all')}
        >
          All Disputes
        </button>
        <button 
          className={filter === 'open' ? 'active' : ''} 
          onClick={() => setFilter('open')}
        >
          Open
        </button>
        <button 
          className={filter === 'investigating' ? 'active' : ''} 
          onClick={() => setFilter('investigating')}
        >
          Investigating
        </button>
        <button 
          className={filter === 'resolved' ? 'active' : ''} 
          onClick={() => setFilter('resolved')}
        >
          Resolved
        </button>
      </div>

      <div className="disputes-container">
        <div className="disputes-list">
          {filteredDisputes.map(dispute => (
            <div 
              key={dispute._id} 
              className={`dispute-card ${selectedDispute?._id === dispute._id ? 'selected' : ''}`}
              onClick={() => setSelectedDispute(dispute)}
            >
              <div className="dispute-header">
                <div className="dispute-id">
                  <strong>#{dispute._id.slice(-6)}</strong>
                  {getSeverityBadge(dispute.severity)}
                </div>
                <div className="dispute-status">
                  {getStatusIcon(dispute.status)}
                  <span>{dispute.status.toUpperCase()}</span>
                </div>
              </div>

              <div className="dispute-info">
                <div className="info-row">
                  <User size={16} />
                  <span>{dispute.reportedBy?.name} vs {dispute.reportedAgainst?.name}</span>
                </div>
                <div className="info-row">
                  <MessageSquare size={16} />
                  <span>{dispute.category}</span>
                </div>
                <div className="info-row">
                  <Clock size={16} />
                  <span>{new Date(dispute.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="dispute-preview">
                <p>{dispute.description.substring(0, 100)}...</p>
              </div>
            </div>
          ))}
        </div>

        {selectedDispute && (
          <div className="dispute-details">
            <div className="details-header">
              <h2>Dispute Details</h2>
              <button 
                className="close-btn"
                onClick={() => setSelectedDispute(null)}
              >
                ×
              </button>
            </div>

            <div className="dispute-full-info">
              <div className="info-section">
                <h3>Case Information</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <label>Dispute ID:</label>
                    <span>#{selectedDispute._id}</span>
                  </div>
                  <div className="info-item">
                    <label>Category:</label>
                    <span>{selectedDispute.category}</span>
                  </div>
                  <div className="info-item">
                    <label>Severity:</label>
                    {getSeverityBadge(selectedDispute.severity)}
                  </div>
                  <div className="info-item">
                    <label>Status:</label>
                    <span>{selectedDispute.status}</span>
                  </div>
                  <div className="info-item">
                    <label>Reported By:</label>
                    <span>{selectedDispute.reportedBy?.name}</span>
                  </div>
                  <div className="info-item">
                    <label>Reported Against:</label>
                    <span>{selectedDispute.reportedAgainst?.name}</span>
                  </div>
                </div>
              </div>

              <div className="info-section">
                <h3>Description</h3>
                <p className="description">{selectedDispute.description}</p>
              </div>

              {selectedDispute.evidence && (
                <div className="info-section">
                  <h3>Evidence</h3>
                  <div className="evidence-list">
                    {selectedDispute.evidence.map((item, index) => (
                      <div key={index} className="evidence-item">
                        <FileText size={16} />
                        <span>{item.type}: {item.filename}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="info-section">
                <h3>Admin Notes</h3>
                <div className="notes-list">
                  {selectedDispute.adminNotes?.map((note, index) => (
                    <div key={index} className="note-item">
                      <div className="note-header">
                        <span className="note-author">{note.admin}</span>
                        <span className="note-date">{new Date(note.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="note-content">{note.content}</p>
                    </div>
                  ))}
                </div>
                <div className="add-note">
                  <textarea 
                    placeholder="Add a note..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        addNote(selectedDispute._id, e.target.value);
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
              </div>

              {selectedDispute.status !== 'resolved' && (
                <div className="resolution-actions">
                  <h3>Resolution Actions</h3>
                  <div className="action-buttons">
                    <button 
                      className="btn investigate"
                      onClick={() => resolveDispute(selectedDispute._id, 'investigating')}
                    >
                      Mark as Investigating
                    </button>
                    <button 
                      className="btn resolve-favor-customer"
                      onClick={() => resolveDispute(selectedDispute._id, 'customer_favor', selectedDispute.bookingAmount)}
                    >
                      Resolve in Customer Favor
                    </button>
                    <button 
                      className="btn resolve-favor-provider"
                      onClick={() => resolveDispute(selectedDispute._id, 'provider_favor')}
                    >
                      Resolve in Provider Favor
                    </button>
                    <button 
                      className="btn resolve-partial"
                      onClick={() => {
                        const refund = prompt('Enter partial refund amount:');
                        if (refund) resolveDispute(selectedDispute._id, 'partial_refund', parseFloat(refund));
                      }}
                    >
                      Partial Resolution
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DisputeResolution;