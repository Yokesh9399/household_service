import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, Clock, MapPin, AlertTriangle } from 'lucide-react';

const AvailableJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await axios.get('/api/bookings/available');
      setJobs(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const acceptJob = async (jobId) => {
    try {
      await axios.post(`/api/bookings/${jobId}/accept`);
      alert('Job accepted successfully!');
      fetchJobs(); // Refresh the list
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to accept job');
    }
  };

  const getPriorityColor = (priority) => {
    const colors = {
      normal: '#3b82f6',
      high: '#f59e0b',
      critical: '#ef4444'
    };
    return colors[priority] || '#6b7280';
  };

  if (loading) return <div className="loading">Loading available jobs...</div>;

  return (
    <div className="available-jobs">
      <div className="page-header">
        <h1>Available Jobs</h1>
        <p>Browse and accept service requests</p>
      </div>

      {jobs.length === 0 ? (
        <div className="empty-state">
          <p>No jobs available at the moment</p>
          <button onClick={fetchJobs} className="btn-primary">Refresh</button>
        </div>
      ) : (
        <div className="jobs-list">
          {jobs.map((job) => (
            <div key={job._id} className="job-card">
              <div className="job-header">
                <div className="service-info">
                  <h3>{job.serviceCategory?.replace('_', ' ').toUpperCase()}</h3>
                  <div 
                    className="priority-badge"
                    style={{ backgroundColor: getPriorityColor(job.priority) }}
                  >
                    {job.isEmergency && <AlertTriangle size={14} />}
                    {job.priority}
                  </div>
                </div>
                <div className="price">
                  <span>₹{job.totalPrice}</span>
                </div>
              </div>
              
              <div className="job-details">
                <div className="detail-item">
                  <Calendar size={16} />
                  <span>{new Date(job.scheduledDate).toLocaleDateString()}</span>
                </div>
                <div className="detail-item">
                  <Clock size={16} />
                  <span>{job.timeSlot}</span>
                </div>
                <div className="detail-item">
                  <MapPin size={16} />
                  <span>{job.serviceAddress}</span>
                </div>
              </div>
              
              <p className="description">{job.description}</p>
              
              {job.customer && (
                <div className="customer-info">
                  <strong>Customer:</strong> {job.customer.name}
                  <span className="phone">{job.customer.phone}</span>
                </div>
              )}
              
              {job.isEmergency && (
                <div className="emergency-notice">
                  <AlertTriangle size={16} />
                  <span>Emergency Service - Immediate Response Required</span>
                </div>
              )}
              
              <div className="job-actions">
                <button 
                  onClick={() => acceptJob(job._id)}
                  className="btn-primary"
                >
                  Accept Job
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AvailableJobs;