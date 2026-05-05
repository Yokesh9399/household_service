import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, Clock, MapPin, Star, AlertTriangle } from 'lucide-react';
import RatingModal from '../../components/RatingModal';
import PaymentModal from '../../components/PaymentModal';

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentBooking, setPaymentBooking] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('/api/bookings/my-bookings');
      setBookings(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    return booking.status === filter;
  });

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      pending_payment: '#f97316',
      assigned: '#3b82f6',
      in_progress: '#10b981',
      completed: '#059669',
      cancelled: '#ef4444'
    };
    return colors[status] || '#6b7280';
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
    fetchBookings(); // Refresh bookings after rating
  };

  const openPaymentModal = (booking) => {
    setPaymentBooking(booking);
    setShowPayment(true);
  };

  const closePaymentModal = () => {
    setShowPayment(false);
    setPaymentBooking(null);
  };

  const handlePaymentSubmitted = () => {
    closePaymentModal();
    fetchBookings();
  };

  if (loading) return <div className="loading">Loading bookings...</div>;

  return (
    <div className="my-bookings">
      <div className="page-header">
        <h1>My Bookings</h1>
        <p>Track all your service requests</p>
      </div>

      <div className="filters">
        <button 
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          All ({bookings.length})
        </button>
        <button 
          className={filter === 'pending' ? 'active' : ''}
          onClick={() => setFilter('pending')}
        >
          Pending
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

      {filteredBookings.length === 0 ? (
        <div className="empty-state">
          <p>No bookings found</p>
          <a href="/customer/book" className="btn-primary">Book a Service</a>
        </div>
      ) : (
        <div className="bookings-list">
          {filteredBookings.map((booking) => (
            <div key={booking._id} className="booking-card">
              <div className="booking-header">
                <div className="service-info">
                  <h3>{booking.serviceCategory?.replace('_', ' ').toUpperCase()}</h3>
                  {booking.isEmergency && (
                    <div className="emergency-badge">
                      <AlertTriangle size={16} />
                      Emergency
                    </div>
                  )}
                </div>
                <div 
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(booking.status) }}
                >
                  {booking.status?.replace('_', ' ')}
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
              
              <p className="description">{booking.description}</p>
              
              {booking.provider && (
                <div className="provider-info">
                  <strong>Provider:</strong> {booking.provider.name}
                  <div className="rating">
                    <Star size={14} fill="currentColor" />
                    <span>{booking.provider.averageRating?.toFixed(1) || 'N/A'}</span>
                  </div>
                </div>
              )}

              {booking.status === 'assigned' && booking.startOTP && (
                <div style={{ marginTop: '16px', padding: '12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', textAlign: 'center' }}>
                  <p style={{ margin: '0 0 8px', fontSize: '14px', color: '#1d4ed8' }}>
                    <strong>Start OTP Required</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: '13px', color: '#3b82f6', marginBottom: '8px' }}>
                    Share this code with the provider when they arrive:
                  </p>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', letterSpacing: '4px', color: '#1e3a8a' }}>
                    {booking.startOTP}
                  </div>
                </div>
              )}
              
              <div className="booking-footer">
                <div className="price">
                  <strong>Total: ₹{booking.totalPrice}</strong>
                </div>
                <div className="actions">
                  {booking.status === 'completed' && !booking.rating && (
                    <button 
                      onClick={() => openRatingModal(booking)}
                      className="btn-primary"
                    >
                      Rate Service
                    </button>
                  )}
                  {booking.status === 'pending_payment' && (
                    <button 
                      onClick={() => openPaymentModal(booking)}
                      className="btn-primary"
                      style={{ background: '#f59e0b' }}
                    >
                      Pay Now to Confirm
                    </button>
                  )}
                  {booking.rating && (
                    <div className="rating-display">
                      <Star size={16} fill="currentColor" className="text-yellow-500" />
                      <span>{booking.rating}/5</span>
                      {booking.review && <p className="review-text">"{booking.review}"</p>}
                    </div>
                  )}
                  {booking.status === 'assigned' && (
                    <button className="btn-secondary">Track Provider</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showRatingModal && selectedBooking && (
        <RatingModal
          booking={selectedBooking}
          onClose={closeRatingModal}
          onRatingSubmitted={handleRatingSubmitted}
        />
      )}

      {showPayment && paymentBooking && (
        <PaymentModal
          booking={paymentBooking}
          onSuccess={handlePaymentSubmitted}
          onClose={closePaymentModal}
        />
      )}
    </div>
  );
};

export default MyBookings;