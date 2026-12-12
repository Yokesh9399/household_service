import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home, Calendar, AlertTriangle, Clock, Users, Settings,
  LogOut, BarChart2, Shield, Database, FileText, Star,
  Briefcase, DollarSign, UserCheck
} from 'lucide-react';
import './Layout.css';

const NAV = {
  customer: [
    { icon: Home,          label: 'Dashboard',         path: '/customer' },
    { icon: Calendar,      label: 'Book Service',       path: '/customer/book' },
    { icon: Clock,         label: 'My Bookings',        path: '/customer/bookings' },
    { icon: AlertTriangle, label: 'Emergency Service',  path: '/customer/emergency' },
  ],
  provider: [
    { icon: Home,          label: 'Dashboard',          path: '/provider' },
    { icon: Briefcase,     label: 'Available Jobs',     path: '/provider/jobs' },
    { icon: Clock,         label: 'My Jobs',            path: '/provider/my-jobs' },
    { icon: DollarSign,    label: 'Earnings',           path: '/provider/earnings' },
    { icon: Star,          label: 'My Ratings',         path: '/provider/ratings' },
    { icon: UserCheck,     label: 'KYC Verification',   path: '/provider/kyc' },
    { icon: Settings,      label: 'Profile',            path: '/provider/profile' },
  ],
  admin: [
    { icon: BarChart2,     label: 'Dashboard',          path: '/admin' },
    { icon: Users,         label: 'User Management',    path: '/admin/users' },
    { icon: UserCheck,     label: 'Provider Management',path: '/admin/providers' },
    { icon: Calendar,      label: 'Booking Monitoring', path: '/admin/bookings' },
    { icon: Shield,        label: 'Dispute Resolution', path: '/admin/disputes' },
    { icon: AlertTriangle, label: 'Emergency Monitor',  path: '/admin/emergency' },
    { icon: Database,      label: 'Database',           path: '/admin/database' },
  ],
};

const ROLE_LABELS = { customer:'Customer', provider:'Provider', admin:'Administrator' };

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = NAV[user?.role] || [];

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">
            <div className="brand-icon">🏠</div>
            <span className="brand-name">Fix<span>Karo</span></span>
          </div>
          <div className="sidebar-user">
            <div className="user-avatar">{user?.name?.charAt(0)?.toUpperCase()}</div>
            <div className="user-details">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{ROLE_LABELS[user?.role]}</div>
            </div>
          </div>
        </div>

        <ul className="nav-items">
          {navItems.map((item) => {
            const active = location.pathname === item.path;
            return (
              <li key={item.path}>
                <a
                  href={item.path}
                  className={`nav-link${active ? ' active' : ''}`}
                  onClick={(e) => { e.preventDefault(); navigate(item.path); }}
                >
                  <item.icon size={18} />
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>

        <button onClick={handleLogout} className="logout-btn">
          <LogOut size={18} />
          Logout
        </button>
      </nav>

      <main className="main-content">
        <div className="content-container">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
