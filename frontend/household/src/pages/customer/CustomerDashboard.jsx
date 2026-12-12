import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, Clock, MapPin, Star, AlertTriangle, Zap, CheckCircle, TrendingUp } from 'lucide-react';
import RatingModal from '../../components/RatingModal';
import './CustomerDashboard.css';

const MOCK_BOOKINGS = [
  { _id:'1', serviceCategory:'plumbing',   priority:'normal',   status:'completed', scheduledDate:new Date('2025-06-10'), timeSlot:'10:00 AM', serviceAddress:'12 Anna Nagar, Chennai', provider:{ name:'Ravi Kumar',  averageRating:4.5 }, rating:4 },
  { _id:'2', serviceCategory:'electrical', priority:'high',     status:'assigned',  scheduledDate:new Date('2025-06-15'), timeSlot:'2:00 PM',  serviceAddress:'45 T Nagar, Chennai',    provider:{ name:'Suresh M',    averageRating:4.2 } },
  { _id:'3', serviceCategory:'cleaning',   priority:'normal',   status:'pending',   scheduledDate:new Date('2025-06-18'), timeSlot:'9:00 AM',  serviceAddress:'12 Anna Nagar, Chennai', provider:null },
];

const STATUS_CONFIG = {
  pending:     { label:'Pending',     cls:'badge-pending'   },
  assigned:    { label:'Assigned',    cls:'badge-assigned'  },
  in_progress: { label:'In Progress', cls:'badge-progress'  },
  completed:   { label:'Completed',   cls:'badge-completed' },
  cancelled:   { label:'Cancelled',   cls:'badge-cancelled' },
};

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const stats = { totalBookings:5, completedBookings:3, pendingBookings:1, emergencyUsed:1 };

  const STAT_CARDS = [
    { icon:Calendar,    label:'Total Bookings',    value:stats.totalBookings,    color:'#168BEE' },
    { icon:CheckCircle, label:'Completed',          value:stats.completedBookings, color:'#10b981' },
    { icon:Clock,       label:'Pending',            value:stats.pendingBookings,   color:'#f59e0b' },
    { icon:AlertTriangle,label:'Emergency Used',   value:`${stats.emergencyUsed}/3`, color:'#ef4444' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1>Welcome back, {user?.name}! 👋</h1>
        <p>Manage your household service bookings</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        {STAT_CARDS.map(({ icon: Icon, label, value, color }) => (
          <div className="stat-card" key={label}>
            <div className="stat-icon" style={{ background:`${color}18` }}>
              <Icon size={22} color={color} />
            </div>
            <div className="stat-content">
              <h3>{label}</h3>
              <div className="stat-value">{value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="dashboard-content">
        <div className="main-section">
          <div className="section-card">
            <div className="section-header">
              <h2>Recent Bookings</h2>
              <a href="/customer/bookings" className="view-all">View All →</a>
            </div>

            {MOCK_BOOKINGS.map((b) => {
              const sc = STATUS_CONFIG[b.status] || { label:b.status, cls:'badge-normal' };
              return (
                <div className="booking-card" key={b._id}>
                  <div className="booking-header">
                    <div>
                      <h3>{b.serviceCategory.replace('_',' ').toUpperCase()}</h3>
                      <div style={{ display:'flex', alignItems:'center', gap:'6px', marginTop:'4px' }}>
                        {b.priority === 'critical' && <AlertTriangle size={13} color="#ef4444" />}
                        <span style={{ fontSize:'0.78rem', color:'var(--muted)', fontWeight:600 }}>{b.priority}</span>
                      </div>
                    </div>
                    <span className={`badge ${sc.cls}`}>{sc.label}</span>
                  </div>

                  <div className="booking-details">
                    <div className="detail-item"><Calendar size={14}/><span>{new Date(b.scheduledDate).toLocaleDateString()}</span></div>
                    <div className="detail-item"><Clock size={14}/><span>{b.timeSlot}</span></div>
                    <div className="detail-item"><MapPin size={14}/><span>{b.serviceAddress}</span></div>
                  </div>

                  {b.provider && (
                    <div className="provider-info">
                      <span>Provider: {b.provider.name}</span>
                      <div className="rating"><Star size={13} fill="currentColor"/>{b.provider.averageRating?.toFixed(1)}</div>
                    </div>
                  )}

                  <div className="booking-actions">
                    {b.status === 'completed' && !b.rating && (
                      <button className="btn-primary" style={{ padding:'8px 18px', fontSize:'0.85rem' }}
                        onClick={() => { setSelectedBooking(b); setShowRatingModal(true); }}>
                        <Star size={14}/> Rate Service
                      </button>
                    )}
                    {b.rating && (
                      <div className="rating-display">
                        <Star size={14} fill="currentColor"/>
                        <span>{b.rating}/5</span>
                        <span className="rated-text">Rated</span>
                      </div>
                    )}
                    {b.status === 'assigned' && (
                      <button className="btn-secondary" style={{ padding:'8px 18px', fontSize:'0.85rem' }}>Track Provider</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        <div className="sidebar-section">
          <div className="section-card">
            <div className="section-header"><h2>Quick Actions</h2></div>
            <div className="action-buttons">
              <a href="/customer/book" className="action-btn"><Calendar size={18}/><span>Book a Service</span></a>
              <a href="/customer/emergency" className="action-btn emergency"><AlertTriangle size={18}/><span>Emergency Service</span></a>
              <a href="/customer/bookings" className="action-btn"><Clock size={18}/><span>My Bookings</span></a>
            </div>
          </div>

          <div className="section-card">
            <div className="section-header"><h2>Service Tips</h2></div>
            <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
              {[
                { icon:Zap,         color:'#f59e0b', tip:'Book early for better availability' },
                { icon:TrendingUp,  color:'#10b981', tip:'Rate providers to help others' },
                { icon:CheckCircle, color:'#168BEE', tip:'Emergency slots limited to 3/month' },
              ].map(({ icon:Icon, color, tip }) => (
                <div key={tip} style={{ display:'flex', alignItems:'center', gap:'10px', padding:'10px', background:'var(--bg)', borderRadius:'10px' }}>
                  <Icon size={16} color={color}/>
                  <span style={{ fontSize:'0.83rem', color:'var(--muted)', fontWeight:500 }}>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showRatingModal && selectedBooking && (
        <RatingModal booking={selectedBooking} onClose={() => { setShowRatingModal(false); setSelectedBooking(null); }} onRatingSubmitted={() => {}} />
      )}
    </div>
  );
};

export default CustomerDashboard;
