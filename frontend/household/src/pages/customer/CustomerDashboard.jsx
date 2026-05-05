import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { Calendar, Clock, MapPin, Star, AlertTriangle } from 'lucide-react';
import RatingModal from '../../components/RatingModal';
import './CustomerDashboard.css';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [bookingsRes, statsRes] = await Promise.all([
        axios.get('/api/bookings/my-bookings'),
        axios.get('/api/users/stats')
      ]);
      
      setBookings(Array.isArray(bookingsRes.data) ? bookingsRes.data.slice(0, 5) : []);
      setStats(statsRes.data || {});
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setBookings([]);
      setStats({});
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      assigned: '#3b82f6',
      in_progress: '#10b981',
      completed: '#059669',
      cancelled: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const getPriorityIcon = (priority) => {
    if (priority === 'critical') return <AlertTriangle className="text-red-500" size={16} />;
    if (priority === 'high') return <Clock className="text-orange-500" size={16} />;
    return <Clock className="text-blue-500" size={16} />;
  };

  const openRatingModal = (booking) => {
    setSelectedBooking(booking);
    setShowRatingModal(true);
  };

  const closeRatingModal = () => {
    setShowRatingModal(false);
    setSelectedBooking(null);
  };

  const handleRatingSubmitted = () => {
    fetchDashboardData(); // Refresh data after rating
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.name}!</h1>
        <p>Manage your household service bookings</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Bookings</h3>
          <div className="stat-value">{stats.totalBookings || 0}</div>
        </div>
        <div className="stat-card">
          <h3>Completed</h3>
          <div className="stat-value">{stats.completedBookings || 0}</div>
        </div>
        <div className="stat-card">
          <h3>Emergency Used</h3>
          <div className="stat-value">{stats.emergencyUsageCount || 0}/3</div>
        </div>
        <div className="stat-card">
          <h3>Emergency Bookings</h3>
          <div className="stat-value">{stats.emergencyBookings || 0}</div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="main-section">
          <div className="recent-bookings">
            <div className="section-header">
              <h2>Recent Bookings</h2>
              <a href="/customer/bookings" className="view-all">View All</a>
            </div>
          
          {!Array.isArray(bookings) || bookings.length === 0 ? (
            <div className="empty-state">
              <p>No bookings yet</p>
              <a href="/customer/book" className="btn-primary">Book Your First Service</a>
            </div>
          ) : (
            <div className="bookings-list">
              {bookings.map((booking) => (
                <div key={booking._id} className="booking-card">
                  <div className="booking-header">
                    <div className="service-info">
                      <h3>{booking.serviceCategory.replace('_', ' ').toUpperCase()}</h3>
                      <div className="priority">
                        {getPriorityIcon(booking.priority)}
                        <span>{booking.priority}</span>
                      </div>
                    </div>
                    <div 
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(booking.status) }}
                    >
                      {booking.status.replace('_', ' ')}
                    </div>
                  </div>
                  
                  <div className="booking-details">
                    <div className="detail-item">
                      <Calendar size={16} />
                      <span>{new Date(booking.scheduledDate).toLocaleDateString()}</span>
                    </div>
                    <div className="detail-item">
                      <Clock size={16} />
                      <span>{booking.timeSlot}</span>
                    </div>
                    <div className="detail-item">
                      <MapPin size={16} />
                      <span>{booking.serviceAddress}</span>
                    </div>
                  </div>
                  
                  {booking.provider && (
                    <div className="provider-info">
                      <strong>Provider:</strong> {booking.provider.name}
                      <div className="rating">
                        <Star size={14} fill="currentColor" />
                        <span>{booking.provider.averageRating?.toFixed(1) || 'N/A'}</span>
                      </div>
                    </div>
                  )}
                  
                  <div className="booking-actions">
                    {booking.status === 'assigned' && (
                      <button className="btn-secondary">Track Provider</button>
                    )}
                    {booking.status === 'completed' && !booking.rating && (
                      <button 
                        onClick={() => openRatingModal(booking)}
                        className="btn-primary"
                      >
                        Rate Service
                      </button>
                    )}
                    {booking.rating && (
                      <div className="rating-display">
                        <Star size={16} fill="currentColor" className="text-yellow-500" />
                        <span>{booking.rating}/5</span>
                        <span className="rated-text">Rated</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          </div>
        </div>

        <div className="sidebar-section">
          <div className="quick-actions">
            <h2>Quick Actions</h2>
            <div className="action-buttons">
              <a href="/customer/book" className="action-btn">
                <Calendar size={24} />
                <span>Book Service</span>
              </a>
              <a href="/customer/emergency" className="action-btn emergency">
                <AlertTriangle size={24} />
                <span>Emergency Service</span>
              </a>
              <a href="/customer/bookings" className="action-btn">
                <Clock size={24} />
                <span>My Bookings</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {showRatingModal && selectedBooking && (
        <RatingModal
          booking={selectedBooking}
          onClose={closeRatingModal}
          onRatingSubmitted={handleRatingSubmitted}
        />
      )}
    </div>
  );
};

export default CustomerDashboard;