import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Filter, Eye, UserPlus, Edit, X, Calendar, MapPin, Clock, DollarSign, Tag, Info } from 'lucide-react';
import './BookingMonitoring.css';

const BookingMonitoring = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [bookings, searchTerm, statusFilter, serviceFilter, dateRange]);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('/api/admin/bookings?limit=1000');
      const data = response.data;
      setBookings(data.bookings || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...bookings];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(booking =>
        booking.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking.provider?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        booking._id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(booking => booking.status === statusFilter);
    }

    // Service filter
    if (serviceFilter !== 'all') {
      filtered = filtered.filter(booking => booking.serviceCategory === serviceFilter);
    }

    // Date range filter
    if (dateRange.start && dateRange.end) {
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.scheduledDate);
        return bookingDate >= new Date(dateRange.start) && bookingDate <= new Date(dateRange.end);
      });
    }

    setFilteredBookings(filtered);
  };

  const getStatusBadge = (status, isEmergency) => {
    const statusClasses = {
      pending: 'status-pending',
      assigned: 'status-active',
      in_progress: 'status-active',
      completed: 'status-completed',
      cancelled: 'status-cancelled'
    };
    
    const statusClass = isEmergency ? 'status-emergency' : statusClasses[status] || 'status-pending';
    const statusText = isEmergency ? 'EMERGENCY' : status?.replace('_', ' ').toUpperCase();
    
    return <span className={`status-badge ${statusClass}`}>{statusText}</span>;
  };

  const getPaymentStatusBadge = (status) => {
    const paymentClasses = {
      paid: 'payment-paid',
      pending: 'payment-pending',
      failed: 'payment-failed'
    };
    
    return <span className={`payment-badge ${paymentClasses[status] || 'payment-pending'}`}>
      {status?.toUpperCase() || 'PENDING'}
    </span>;
  };

  const handleAction = (action, bookingId) => {
    switch (action) {
      case 'view':
        const booking = bookings.find(b => b._id === bookingId);
        setSelectedBooking(booking);
        break;
      case 'assign':
        console.log('Assign provider:', bookingId);
        break;
      case 'update':
        console.log('Update status:', bookingId);
        break;
      case 'cancel':
        console.log('Cancel booking:', bookingId);
        break;
    }
  };

  const serviceTypes = [...new Set(bookings.map(b => b.serviceCategory).filter(Boolean))];

  if (loading) return <div className="loading">Loading bookings...</div>;

  return (
    <div className="booking-monitoring">
      <div className="page-header">
        <h1>Booking Management</h1>
        <p>Monitor and manage all service bookings</p>
      </div>

      {/* Filters Section */}
      <div className="filters-section">
        <div className="search-bar">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search by customer, provider, or booking ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="filter-controls">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          
          <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)}>
            <option value="all">All Services</option>
            {serviceTypes.map(service => (
              <option key={service} value={service}>
                {service.replace('_', ' ').toUpperCase()}
              </option>
            ))}
          </select>
          
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
            placeholder="Start Date"
          />
          
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
            placeholder="End Date"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="table-container" style={{maxHeight: '70vh', overflowY: 'auto'}}>
        <table className="bookings-table">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Customer</th>
              <th>Service Type</th>
              <th>Provider</th>
              <th>Date & Time</th>
              <th>Location</th>
              <th>Status</th>
              <th>Amount</th>
              <th>Payment</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.map((booking) => (
              <tr key={booking._id}>
                <td className="booking-id">#{booking._id.slice(-6)}</td>
                <td className="customer-info">
                  <div>
                    <strong>{booking.customer?.name}</strong>
                    <span>{booking.customer?.email}</span>
                  </div>
                </td>
                <td>{booking.serviceCategory?.replace('_', ' ').toUpperCase()}</td>
                <td>{booking.provider?.name || 'Not Assigned'}</td>
                <td>
                  <div>
                    <strong>{new Date(booking.scheduledDate).toLocaleDateString()}</strong>
                    <span>{booking.timeSlot}</span>
                  </div>
                </td>
                <td className="location">{booking.serviceAddress}</td>
                <td>{getStatusBadge(booking.status, booking.isEmergency)}</td>
                <td className="amount">₹{booking.totalPrice || booking.basePrice}</td>
                <td>{getPaymentStatusBadge(booking.paymentStatus)}</td>
                <td className="actions">
                  <button onClick={() => handleAction('view', booking._id)} title="View Details">
                    <Eye size={16} />
                  </button>
                  {booking.status === 'pending' && (
                    <button onClick={() => handleAction('assign', booking._id)} title="Assign Provider">
                      <UserPlus size={16} />
                    </button>
                  )}
                  <button onClick={() => handleAction('update', booking._id)} title="Update Status">
                    <Edit size={16} />
                  </button>
                  {['pending', 'assigned'].includes(booking.status) && (
                    <button onClick={() => handleAction('cancel', booking._id)} title="Cancel Booking" className="cancel-btn">
                      <X size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Total Count */}
      <div className="total-info">
        <p>Total bookings: {filteredBookings.length}</p>
      </div>

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="booking-modal-overlay">
          <div className="booking-modal-content">
            <div className="modal-header">
              <h2>Booking Details #{selectedBooking._id.slice(-6)}</h2>
              <button 
                className="close-modal-btn" 
                onClick={() => setSelectedBooking(null)}
              >
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-section">
                <h3><Info size={18} /> General Information</h3>
                <p><strong>Service:</strong> {selectedBooking.serviceCategory?.replace('_', ' ').toUpperCase()}</p>
                <p><strong>Status:</strong> {selectedBooking.status?.replace('_', ' ').toUpperCase()}</p>
                <p><strong>Priority:</strong> {selectedBooking.priority?.toUpperCase()}</p>
                <p className={selectedBooking.isEmergency ? 'text-red-500 font-bold' : ''}>
                  <strong>Emergency:</strong> {selectedBooking.isEmergency ? 'YES' : 'NO'}
                </p>
              </div>
              <div className="detail-section">
                <h3><Calendar size={18} /> Schedule & Location</h3>
                <p><strong>Date:</strong> {new Date(selectedBooking.scheduledDate).toLocaleDateString()}</p>
                <p><strong>Time Slot:</strong> {selectedBooking.timeSlot}</p>
                <p><strong>Address:</strong> {selectedBooking.serviceAddress}</p>
              </div>
              <div className="detail-section">
                <h3><UserPlus size={18} /> People</h3>
                <p><strong>Customer:</strong> {selectedBooking.customer?.name} ({selectedBooking.customer?.email})</p>
                <p><strong>Customer Phone:</strong> {selectedBooking.customer?.phone || 'N/A'}</p>
                <p><strong>Provider:</strong> {selectedBooking.provider?.name || 'Not assigned yet'} {selectedBooking.provider?.email ? `(${selectedBooking.provider.email})` : ''}</p>
              </div>
              <div className="detail-section">
                <h3><DollarSign size={18} /> Pricing & Payment</h3>
                <p><strong>Base Price:</strong> ₹{selectedBooking.basePrice}</p>
                {selectedBooking.isEmergency && <p><strong>Emergency Fee:</strong> ₹{selectedBooking.emergencyFee}</p>}
                <p><strong>Total Price:</strong> ₹{selectedBooking.totalPrice}</p>
                <p><strong>Payment Status:</strong> {selectedBooking.paymentStatus?.toUpperCase()}</p>
              </div>
              <div className="detail-section full-width">
                <h3><Tag size={18} /> Description</h3>
                <p className="description-text">{selectedBooking.description || 'No description provided.'}</p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedBooking(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingMonitoring;