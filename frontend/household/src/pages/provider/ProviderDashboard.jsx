import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Star, Clock, DollarSign, CheckCircle, AlertTriangle, Briefcase, TrendingUp, MapPin, Calendar } from 'lucide-react';
import './ProviderDashboard.css';

const MOCK_RECENT = [
  { _id:'j1', serviceCategory:'plumbing',   status:'completed', scheduledDate:new Date('2025-06-10'), totalPrice:650,  rating:5, customer:{ name:'Anita R.' } },
  { _id:'j2', serviceCategory:'electrical', status:'completed', scheduledDate:new Date('2025-06-08'), totalPrice:800,  rating:4, customer:{ name:'Karthik S.' } },
  { _id:'j3', serviceCategory:'cleaning',   status:'completed', scheduledDate:new Date('2025-06-05'), totalPrice:450,  rating:5, customer:{ name:'Priya M.' } },
];

const STATUS_COLOR = { completed:'#10b981', assigned:'#168BEE', in_progress:'#f59e0b', cancelled:'#ef4444' };

const ProviderDashboard = () => {
  const { user } = useAuth();
  const [available, setAvailable] = useState(true);

  const stats = [
    { icon:Briefcase,   label:'Total Jobs',      value:user?.completedJobs || 12,  color:'#168BEE' },
    { icon:CheckCircle, label:'Completed',        value:user?.completedJobs || 12,  color:'#10b981' },
    { icon:DollarSign,  label:'Total Earnings',   value:'₹9,800',                   color:'#f59e0b' },
    { icon:Star,        label:'Avg Rating',       value:(user?.averageRating||4.7).toFixed(1), color:'#8b5cf6' },
  ];

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'28px', flexWrap:'wrap', gap:'16px' }}>
        <div>
          <h1 style={{ fontSize:'1.75rem', fontWeight:'800', color:'var(--text)', marginBottom:'4px' }}>
            Welcome back, {user?.name}! 👋
          </h1>
          <p style={{ color:'var(--muted)' }}>Here are your latest job opportunities</p>
        </div>

        {/* Availability Toggle */}
        <div style={{
          display:'flex', alignItems:'center', gap:'12px',
          padding:'14px 20px', background:'var(--white)',
          border:'1px solid var(--border)', borderRadius:'14px',
          boxShadow:'var(--shadow-sm)'
        }}>
          <span style={{ fontSize:'0.88rem', fontWeight:'700', color:'var(--text)' }}>Availability</span>
          <button
            onClick={() => setAvailable(a => !a)}
            style={{
              width:'52px', height:'28px', borderRadius:'14px', border:'none', cursor:'pointer',
              background:available ? 'linear-gradient(135deg,#168BEE,#35C6FF)' : '#e2e8f0',
              position:'relative', transition:'all 0.3s ease',
              boxShadow:available ? '0 4px 12px rgba(22,139,238,0.35)' : 'none'
            }}
          >
            <div style={{
              position:'absolute', top:'4px',
              left:available ? '28px' : '4px',
              width:'20px', height:'20px', borderRadius:'50%',
              background:'#fff', transition:'left 0.3s ease',
              boxShadow:'0 2px 6px rgba(0,0,0,0.15)'
            }}/>
          </button>
          <span style={{ fontSize:'0.82rem', fontWeight:'700', color:available ? '#10b981' : 'var(--muted)' }}>
            {available ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Provider Status Banner */}
      {user?.providerStatus === 'verified' && (
        <div className="alert alert-success" style={{ marginBottom:'24px' }}>
          <CheckCircle size={18}/>
          <span>Your account is <strong>verified</strong> and eligible for emergency jobs.</span>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        {stats.map(({ icon:Icon, label, value, color }) => (
          <div className="stat-card" key={label}>
            <div className="stat-icon" style={{ background:`${color}18` }}>
              <Icon size={22} color={color}/>
            </div>
            <div className="stat-content">
              <h3>{label}</h3>
              <div className="stat-value">{value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-content">
        <div className="main-section">
          {/* Recent Jobs */}
          <div className="section-card">
            <div className="section-header">
              <h2>Recent Jobs</h2>
              <a href="/provider/my-jobs" className="view-all">View All →</a>
            </div>
            {MOCK_RECENT.map(job => (
              <div className="booking-card" key={job._id}>
                <div className="booking-header">
                  <div>
                    <h3>{job.serviceCategory.replace('_',' ').toUpperCase()}</h3>
                    <span style={{ fontSize:'0.8rem', color:'var(--muted)' }}>Customer: {job.customer.name}</span>
                  </div>
                  <span className="badge badge-completed">Completed</span>
                </div>
                <div className="booking-details">
                  <div className="detail-item"><Calendar size={14}/><span>{new Date(job.scheduledDate).toLocaleDateString()}</span></div>
                  <div className="detail-item"><DollarSign size={14}/><span>₹{job.totalPrice}</span></div>
                  {job.rating && <div className="detail-item"><Star size={14} color="#f59e0b"/><span>{job.rating}/5</span></div>}
                </div>
              </div>
            ))}
          </div>

          {/* Performance */}
          <div className="section-card">
            <div className="section-header"><h2>Performance Overview</h2></div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'16px' }}>
              {[
                { label:'Success Rate',   value:'96%',  color:'#10b981' },
                { label:'Avg Response',   value:'8 min',color:'#168BEE' },
                { label:'Repeat Clients', value:'42%',  color:'#8b5cf6' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ textAlign:'center', padding:'20px', background:'var(--bg)', borderRadius:'12px', border:'1px solid var(--border)' }}>
                  <div style={{ fontSize:'1.6rem', fontWeight:'800', color }}>{value}</div>
                  <div style={{ fontSize:'0.78rem', fontWeight:'600', color:'var(--muted)', marginTop:'4px', textTransform:'uppercase', letterSpacing:'0.5px' }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="sidebar-section">
          <div className="section-card">
            <div className="section-header"><h2>Quick Actions</h2></div>
            <div className="action-buttons">
              <a href="/provider/jobs"    className="action-btn"><Briefcase size={18}/><span>Available Jobs</span></a>
              <a href="/provider/my-jobs" className="action-btn"><Clock size={18}/><span>My Jobs</span></a>
              <a href="/provider/profile" className="action-btn"><Star size={18}/><span>My Profile</span></a>
            </div>
          </div>

          <div className="section-card">
            <div className="section-header"><h2>KYC Status</h2></div>
            <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
              {[
                { label:'Identity Proof', status:'Approved' },
                { label:'Address Proof',  status:'Approved' },
                { label:'Skill Cert.',    status:'Pending'  },
              ].map(({ label, status }) => (
                <div key={label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 14px', background:'var(--bg)', borderRadius:'10px' }}>
                  <span style={{ fontSize:'0.85rem', fontWeight:'600', color:'var(--text)' }}>{label}</span>
                  <span className={`badge ${status === 'Approved' ? 'badge-completed' : 'badge-pending'}`}>{status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderDashboard;
