import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Auth pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';

// Customer pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import BookService from './pages/customer/BookService';
import MyBookings from './pages/customer/MyBookings';
import EmergencyService from './pages/customer/EmergencyService';

// Provider pages
import ProviderDashboard from './pages/provider/ProviderDashboard';
import AvailableJobs from './pages/provider/AvailableJobs';
import MyJobs from './pages/provider/MyJobs';
import ProviderProfile from './pages/provider/ProviderProfile';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import ProviderManagement from './pages/admin/ProviderManagement';
import BookingMonitoring from './pages/admin/BookingMonitoring';
import DisputeResolution from './pages/admin/DisputeResolution';
import DatabaseManagement from './pages/admin/DatabaseManagement';

import './App.css';

const DashboardRouter = () => {
  const { user } = useAuth();
  
  if (!user) return <Navigate to="/login" replace />;
  
  switch (user.role) {
    case 'customer':
      return <Navigate to="/customer" replace />;
    case 'provider':
      return <Navigate to="/provider" replace />;
    case 'admin':
      return <Navigate to="/admin" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            
            {/* Dashboard redirect */}
            <Route path="/dashboard" element={<DashboardRouter />} />
            <Route path="/" element={<DashboardRouter />} />
            
            {/* Customer routes */}
            <Route path="/customer" element={
              <ProtectedRoute allowedRoles={['customer']}>
                <Layout>
                  <CustomerDashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/customer/book" element={
              <ProtectedRoute allowedRoles={['customer']}>
                <Layout>
                  <BookService />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/customer/bookings" element={
              <ProtectedRoute allowedRoles={['customer']}>
                <Layout>
                  <MyBookings />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/customer/emergency" element={
              <ProtectedRoute allowedRoles={['customer']}>
                <Layout>
                  <EmergencyService />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* Provider routes */}
            <Route path="/provider" element={
              <ProtectedRoute allowedRoles={['provider']}>
                <Layout>
                  <ProviderDashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/provider/jobs" element={
              <ProtectedRoute allowedRoles={['provider']}>
                <Layout>
                  <AvailableJobs />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/provider/my-jobs" element={
              <ProtectedRoute allowedRoles={['provider']}>
                <Layout>
                  <MyJobs />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/provider/profile" element={
              <ProtectedRoute allowedRoles={['provider']}>
                <Layout>
                  <ProviderProfile />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* Admin routes */}
            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <AdminDashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <UserManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/admin/providers" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <ProviderManagement />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/admin/bookings" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <BookingMonitoring />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/admin/disputes" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <DisputeResolution />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/admin/database" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout>
                  <DatabaseManagement />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* Unauthorized page */}
            <Route path="/unauthorized" element={
              <div className="unauthorized">
                <h1>Access Denied</h1>
                <p>You don't have permission to access this page.</p>
              </div>
            } />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;