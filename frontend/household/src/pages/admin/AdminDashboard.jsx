import React from 'react';
import { Users, UserCheck, Calendar, AlertTriangle, DollarSign, TrendingUp, Database, Shield, CheckCircle } from 'lucide-react';
import './AdminDashboard.css';

const STATS = [
  { icon:Users,         label:'Total Users',        value:'124',   sub:'+12 this month',  color:'#168BEE' },
  { icon:UserCheck,     label:'Service Providers',   value:'38',    sub:'28 active',       color:'#10b981' },
  { icon:Calendar,      label:'Total Bookings',      value:'310',   sub:'+24 this week',   color:'#8b5cf6' },
  { icon:AlertTriangle, label:'Emergency Bookings',  value:'22',    sub:'7% of total',     color:'#ef4444' },
  { icon:DollarSign,    label:'Monthly Revenue',     value:'₹84.5K',sub:'+18% vs last mo', color:'#f59e0b' },
  { icon:TrendingUp,    label:'Completion Rate',     value:'94.2%', sub:'Industry avg 87%',color:'#06b6d4' },
];

const PROVIDER_STATUS = [
  { label:'Active',      count:28, color:'#10b981' },
  { label:'New',         count:6,  color:'#f59e0b' },
  { label:'Suspended',   count:4,  color:'#ef4444' },
];

const RECENT_ACTIVITY = [
  { type:'booking',  msg:'New plumbing booking — Anna Nagar',    time:'2 min ago',  color:'#168BEE' },
  { type:'provider', msg:'Provider Ravi Kumar completed a job',  time:'15 min ago', color:'#10b981' },
  { type:'kyc',      msg:'KYC submitted by Suresh M',            time:'1 hr ago',   color:'#8b5cf6' },
  { type:'alert',    msg:'Emergency booking — T Nagar',          time:'2 hr ago',   color:'#ef4444' },
];

const AdminDashboard = () => (
  <div>
    <div className="page-header">
      <h1>Admin Dashboard</h1>
      <p>Platform overview and management</p>
    </div>

    {/* Stats */}
    <div className="stats-grid" style={{ gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))' }}>
      {STATS.map(({ icon:Icon, label, value, sub, color }) => (
        <div className="stat-card" key={label}>
          <div className="stat-icon" style={{ background:`${color}18` }}>
            <Icon size={22} color={color}/>
          </div>
          <div className="stat-content">
            <h3>{label}</h3>
            <div className="stat-value">{value}</div>
            <div style={{ fontSize:'0.75rem', color:'var(--muted)', marginTop:'2px' }}>{sub}</div>
          </div>
        </div>
      ))}
    </div>

    <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:'24px' }}>
      {/* Left */}
      <div style={{ display:'flex', flexDirection:'column', gap:'24px' }}>

        {/* Provider Status */}
        <div className="section-card">
          <div className="section-header"><h2>Provider Status Distribution</h2></div>
          <div style={{ display:'flex', gap:'16px', flexWrap:'wrap' }}>
            {PROVIDER_STATUS.map(({ label, count, color }) => (
              <div key={label} style={{
                flex:'1', minWidth:'100px', padding:'20px', borderRadius:'12px',
                background:`${color}10`, border:`1px solid ${color}30`, textAlign:'center'
              }}>
                <div style={{ fontSize:'2rem', fontWeight:'800', color }}>{count}</div>
                <div style={{ fontSize:'0.82rem', fontWeight:'700', color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginTop:'4px' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Management Actions */}
        <div className="section-card">
          <div className="section-header"><h2>Management Actions</h2></div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:'14px' }}>
            {[
              { icon:Users,         label:'Manage Users',       path:'/admin/users',     color:'#168BEE' },
              { icon:UserCheck,     label:'Providers',          path:'/admin/providers', color:'#10b981' },
              { icon:Calendar,      label:'Bookings',           path:'/admin/bookings',  color:'#8b5cf6' },
              { icon:Shield,        label:'Disputes',           path:'/admin/disputes',  color:'#f59e0b' },
              { icon:AlertTriangle, label:'Emergency Monitor',  path:'/admin/emergency', color:'#ef4444' },
              { icon:Database,      label:'Database',           path:'/admin/database',  color:'#06b6d4' },
            ].map(({ icon:Icon, label, path, color }) => (
              <a key={label} href={path} style={{
                display:'flex', flexDirection:'column', alignItems:'center', gap:'10px',
                padding:'20px 14px', borderRadius:'14px',
                background:`${color}08`, border:`1px solid ${color}20`,
                textDecoration:'none', transition:'all 0.25s ease',
                cursor:'pointer'
              }}
              onMouseEnter={e => { e.currentTarget.style.background=`${color}18`; e.currentTarget.style.transform='translateY(-3px)'; }}
              onMouseLeave={e => { e.currentTarget.style.background=`${color}08`; e.currentTarget.style.transform='translateY(0)'; }}>
                <div style={{ width:'44px', height:'44px', borderRadius:'12px', background:`${color}20`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <Icon size={20} color={color}/>
                </div>
                <span style={{ fontSize:'0.82rem', fontWeight:'700', color:'var(--text)', textAlign:'center' }}>{label}</span>
              </a>
            ))}
          </div>
        </div>

        {/* Emergency Monitoring */}
        <div className="section-card">
          <div className="section-header"><h2>Emergency Usage Monitoring</h2></div>
          <div className="alert alert-warning" style={{ marginBottom:'16px' }}>
            <AlertTriangle size={18}/>
            <span>Users with 3+ emergency requests this month (potential misuse)</span>
          </div>
          <div className="empty-state" style={{ padding:'30px' }}>
            <CheckCircle size={32} color="#10b981"/>
            <p>No emergency misuse detected this month</p>
          </div>
        </div>
      </div>

      {/* Right */}
      <div style={{ display:'flex', flexDirection:'column', gap:'24px' }}>
        {/* Recent Activity */}
        <div className="section-card">
          <div className="section-header"><h2>Recent Activity</h2></div>
          <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
            {RECENT_ACTIVITY.map(({ msg, time, color }, i) => (
              <div key={i} style={{ display:'flex', gap:'12px', alignItems:'flex-start', padding:'12px', background:'var(--bg)', borderRadius:'10px' }}>
                <div style={{ width:'8px', height:'8px', borderRadius:'50%', background:color, marginTop:'6px', flexShrink:0 }}/>
                <div>
                  <div style={{ fontSize:'0.85rem', fontWeight:'600', color:'var(--text)' }}>{msg}</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--muted)', marginTop:'2px' }}>{time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Status */}
        <div className="section-card">
          <div className="section-header"><h2>System Status</h2></div>
          {[
            { label:'API Server',    status:'Operational', color:'#10b981' },
            { label:'Database',      status:'Operational', color:'#10b981' },
            { label:'Payments',      status:'Operational', color:'#10b981' },
            { label:'Notifications', status:'Degraded',    color:'#f59e0b' },
          ].map(({ label, status, color }) => (
            <div key={label} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
              <span style={{ fontSize:'0.88rem', fontWeight:'600', color:'var(--text)' }}>{label}</span>
              <span style={{ fontSize:'0.78rem', fontWeight:'700', color, background:`${color}15`, padding:'3px 10px', borderRadius:'20px' }}>{status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default AdminDashboard;
