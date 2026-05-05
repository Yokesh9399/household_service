import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, User, Home, Settings, AlertTriangle } from 'lucide-react';
import './Layout.css';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();

  const getNavItems = () => {
    switch (user?.role) {
      case 'customer':
        return [
          { icon: Home, label: 'Dashboard', path: '/customer' },
          { icon: Settings, label: 'Book Service', path: '/customer/book' },
          { icon: User, label: 'My Bookings', path: '/customer/bookings' },
          { icon: AlertTriangle, label: 'Emergency', path: '/customer/emergency' }
        ];
      case 'provider':
        return [
          { icon: Home, label: 'Dashboard', path: '/provider' },
          { icon: Settings, label: 'Available Jobs', path: '/provider/jobs' },
          { icon: User, label: 'My Jobs', path: '/provider/my-jobs' },
          { icon: Settings, label: 'Profile', path: '/provider/profile' }
        ];
      case 'admin':
        return [
          { icon: Home, label: 'Dashboard', path: '/admin' },
          { icon: User, label: 'Users', path: '/admin/users' },
          { icon: Settings, label: 'Providers', path: '/admin/providers' },
          { icon: Settings, label: 'Bookings', path: '/admin/bookings' }
        ];
      default:
        return [];
    }
  };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h2>Household Services</h2>
          <div className="user-info">
            <span>{user?.name}</span>
            <span className="role">{user?.role}</span>
          </div>
        </div>
        
        <ul className="nav-items">
          {getNavItems().map((item, index) => (
            <li key={index}>
              <a href={item.path} className="nav-link">
                <item.icon size={20} />
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        
        <button onClick={logout} className="logout-btn">
          <LogOut size={20} />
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