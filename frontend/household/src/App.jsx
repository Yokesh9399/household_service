import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import CustomerDashboard  from './pages/customer/CustomerDashboard';
import BookService        from './pages/customer/BookService';
import MyBookings         from './pages/customer/MyBookings';
import EmergencyService   from './pages/customer/EmergencyService';

import ProviderDashboard  from './pages/provider/ProviderDashboard';
import AvailableJobs      from './pages/provider/AvailableJobs';
import MyJobs             from './pages/provider/MyJobs';
import ProviderProfile    from './pages/provider/ProviderProfile';

import AdminDashboard     from './pages/admin/AdminDashboard';
import UserManagement     from './pages/admin/UserManagement';
import ProviderManagement from './pages/admin/ProviderManagement';
import BookingMonitoring  from './pages/admin/BookingMonitoring';
import DisputeResolution  from './pages/admin/DisputeResolution';
import DatabaseManagement from './pages/admin/DatabaseManagement';

import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import './App.css';

/* ── Role Picker ─────────────────────────────────────────────────────────── */
const RolePicker = () => {
  const { loginAs } = useAuth();
  const navigate = useNavigate();

  const handleSelect = (role) => {
    loginAs(role);
    navigate(role === 'admin' ? '/admin' : role === 'provider' ? '/provider' : '/customer');
  };

  return (
    <div style={{
      minHeight:'100vh', background:'linear-gradient(135deg,#102A56 0%,#1a3a6e 60%,#0f2040 100%)',
      display:'flex', alignItems:'center', justifyContent:'center', padding:'20px'
    }}>
      {/* Background glow */}
      <div style={{
        position:'fixed', top:'20%', left:'50%', transform:'translateX(-50%)',
        width:'600px', height:'600px', borderRadius:'50%',
        background:'radial-gradient(circle,rgba(22,139,238,0.15) 0%,transparent 70%)',
        pointerEvents:'none'
      }}/>

      <div style={{ textAlign:'center', maxWidth:'520px', width:'100%', position:'relative', zIndex:1 }}>
        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'12px', marginBottom:'12px' }}>
          <div style={{
            width:'52px', height:'52px', borderRadius:'14px',
            background:'linear-gradient(135deg,#168BEE,#35C6FF)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:'1.6rem', boxShadow:'0 8px 32px rgba(22,139,238,0.4)'
          }}>🏠</div>
          <span style={{ fontSize:'2rem', fontWeight:'800', color:'#fff', letterSpacing:'-0.5px' }}>
            Fix<span style={{ color:'#28A9FF' }}>Karo</span>
          </span>
        </div>

        <p style={{ color:'rgba(255,255,255,0.55)', fontSize:'0.95rem', marginBottom:'48px' }}>
          Household Services Marketplace
        </p>

        <div style={{
          background:'rgba(255,255,255,0.06)', backdropFilter:'blur(16px)',
          border:'1px solid rgba(255,255,255,0.12)', borderRadius:'24px', padding:'40px'
        }}>
          <h2 style={{ color:'#fff', fontSize:'1.4rem', fontWeight:'700', marginBottom:'8px' }}>
            Select Your Role
          </h2>
          <p style={{ color:'rgba(255,255,255,0.5)', fontSize:'0.9rem', marginBottom:'32px' }}>
            Choose how you want to continue
          </p>

          <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            {[
              { role:'customer', label:'Enter as Customer',  emoji:'👤', desc:'Book household services',       color:'#168BEE' },
              { role:'provider', label:'Enter as Provider',  emoji:'🔧', desc:'Accept and manage jobs',        color:'#10b981' },
              { role:'admin',    label:'Enter as Admin',     emoji:'⚙️', desc:'Manage the platform',           color:'#8b5cf6' },
            ].map(({ role, label, emoji, desc, color }) => (
              <button
                key={role}
                onClick={() => handleSelect(role)}
                style={{
                  display:'flex', alignItems:'center', gap:'16px',
                  padding:'18px 22px',
                  background:'rgba(255,255,255,0.06)',
                  border:`1px solid rgba(255,255,255,0.1)`,
                  borderRadius:'14px', cursor:'pointer',
                  transition:'all 0.25s ease', textAlign:'left',
                  fontFamily:'inherit',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = `rgba(${color === '#168BEE' ? '22,139,238' : color === '#10b981' ? '16,185,129' : '139,92,246'},0.15)`;
                  e.currentTarget.style.borderColor = color;
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div style={{
                  width:'44px', height:'44px', borderRadius:'12px',
                  background:`${color}22`, border:`1px solid ${color}44`,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:'1.3rem', flexShrink:0
                }}>{emoji}</div>
                <div>
                  <div style={{ color:'#fff', fontWeight:'700', fontSize:'0.95rem' }}>{label}</div>
                  <div style={{ color:'rgba(255,255,255,0.45)', fontSize:'0.82rem', marginTop:'2px' }}>{desc}</div>
                </div>
                <div style={{ marginLeft:'auto', color:'rgba(255,255,255,0.3)', fontSize:'1.2rem' }}>›</div>
              </button>
            ))}
          </div>
        </div>

        <p style={{ color:'rgba(255,255,255,0.25)', fontSize:'0.78rem', marginTop:'24px' }}>
          Demo mode — no backend required
        </p>
      </div>
    </div>
  );
};

/* ── Dashboard Router ────────────────────────────────────────────────────── */
const DashboardRouter = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (user.role === 'customer') return <Navigate to="/customer" replace />;
  if (user.role === 'provider') return <Navigate to="/provider" replace />;
  if (user.role === 'admin')    return <Navigate to="/admin"    replace />;
  return <Navigate to="/" replace />;
};

const W = (role, El) => (
  <ProtectedRoute allowedRoles={[role]}>
    <Layout><El /></Layout>
  </ProtectedRoute>
);

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/"          element={<RolePicker />} />
          <Route path="/login"      element={<Login />} />
          <Route path="/register"   element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard" element={<DashboardRouter />} />

          {/* Customer */}
          <Route path="/customer"           element={W('customer', CustomerDashboard)} />
          <Route path="/customer/book"      element={W('customer', BookService)} />
          <Route path="/customer/bookings"  element={W('customer', MyBookings)} />
          <Route path="/customer/emergency" element={W('customer', EmergencyService)} />

          {/* Provider */}
          <Route path="/provider"           element={W('provider', ProviderDashboard)} />
          <Route path="/provider/jobs"      element={W('provider', AvailableJobs)} />
          <Route path="/provider/my-jobs"   element={W('provider', MyJobs)} />
          <Route path="/provider/profile"   element={W('provider', ProviderProfile)} />

          {/* Admin */}
          <Route path="/admin"              element={W('admin', AdminDashboard)} />
          <Route path="/admin/users"        element={W('admin', UserManagement)} />
          <Route path="/admin/providers"    element={W('admin', ProviderManagement)} />
          <Route path="/admin/bookings"     element={W('admin', BookingMonitoring)} />
          <Route path="/admin/disputes"     element={W('admin', DisputeResolution)} />
          <Route path="/admin/database"     element={W('admin', DatabaseManagement)} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
