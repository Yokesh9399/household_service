import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, Clock, MapPin, Star, CheckCircle } from 'lucide-react';
import StartOTPModal from '../../components/StartOTPModal';

const MyJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await axios.get('/api/providers/jobs');
      setJobs(Array.isArray(response.data.jobs) ? response.data.jobs : []);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const startJob = async (jobId, otp) => {
    // The modal handles its own try/catch and error display, 
    // so we just return the promise and it will await it.
    await axios.post(`/api/bookings/${jobId}/start`, { otp });
    setShowOTPModal(false);
    setSelectedJob(null);
    fetchJobs();
  };

  const completeJob = async (jobId) => {
    try {
      await axios.post(`/api/bookings/${jobId}/complete`, { workProof: [] });
      alert('Job completed successfully!');
      fetchJobs();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to complete job');
    }
  };

  const filteredJobs = jobs.filter(job => {
    if (filter === 'all') return true;
    return job.status === filter;
  });

  const getStatusColor = (status) => {
    const colors = {
      assigned: '#3b82f6',
      in_progress: '#10b981',
      completed: '#059669',
      cancelled: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  if (loading) return <div className="loading">Loading your jobs...</div>;

  return (
    <div className="my-jobs">
      <div className="page-header">
        <h1>My Jobs</h1>
        <p>Manage your accepted service requests</p>
      </div>

      <div className="filters">
        <button 
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          All ({jobs.length})
        </button>
        <button 
          className={filter === 'assigned' ? 'active' : ''}
          onClick={() => setFilter('assigned')}
        >
          Assigned
        </button>
        <button 
          className={filter === 'in_progress' ? 'active' : ''}
          onClick={() => setFilter('in_progress')}
        >
          In Progress
        </button>
        <button 
          className={filter === 'completed' ? 'active' : ''}
          onClick={() => setFilter('completed')}
        >
          Completed
        </button>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="empty-state">
          <p>No jobs found</p>
          <a href="/provider/jobs" className="btn-primary">Browse Available Jobs</a>
        </div>
      ) : (
        <div className="jobs-list">
          {filteredJobs.map((job) => (
            <div key={job._id} className="job-card">
              <div className="job-header">
                <div className="service-info">
                  <h3>{job.serviceCategory?.replace('_', ' ').toUpperCase()}</h3>
                  <div 
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(job.status) }}
                  >
                    {job.status?.replace('_', ' ')}
                  </div>
                </div>
                <div className="price">
                  <strong>₹{job.totalPrice}</strong>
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
              
              {job.rating && (
                <div className="job-rating">
                  <Star size={16} fill="currentColor" />
                  <span>{job.rating}/5</span>
                  {job.review && <p className="review">"{job.review}"</p>}
                </div>
              )}
              
              <div className="job-actions">
                {job.status === 'assigned' && (
                  <button 
                    onClick={() => {
                      setSelectedJob(job);
                      setShowOTPModal(true);
                    }}
                    className="btn-primary"
                  >
                    Start Job
                  </button>
                )}
                {job.status === 'in_progress' && (
                  <button 
                    onClick={() => completeJob(job._id)}
                    className="btn-success"
                  >
                    <CheckCircle size={16} />
                    Complete Job
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showOTPModal && selectedJob && (
        <StartOTPModal
          job={selectedJob}
          onSubmit={startJob}
          onClose={() => {
            setShowOTPModal(false);
            setSelectedJob(null);
          }}
        />
      )}
    </div>
  );
};

export default MyJobs;