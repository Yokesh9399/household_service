import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, UserCheck, Calendar, AlertTriangle, DollarSign, TrendingUp, Database } from 'lucide-react';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [emergencyMonitoring, setEmergencyMonitoring] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [analyticsRes, emergencyRes] = await Promise.all([
        axios.get('/api/admin/analytics'),
        axios.get('/api/admin/emergency-monitoring')
      ]);
      
      setAnalytics(analyticsRes.data);
      setEmergencyMonitoring(emergencyRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading admin dashboard...</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <p>System overview and management</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Users className="text-blue-500" />
          </div>
          <div className="stat-content">
            <h3>Total Users</h3>
            <div className="stat-value">{analytics?.totalUsers || 0}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <UserCheck className="text-green-500" />
          </div>
          <div className="stat-content">
            <h3>Service Providers</h3>
            <div className="stat-value">{analytics?.totalProviders || 0}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <Calendar className="text-purple-500" />
          </div>
          <div className="stat-content">
            <h3>Total Bookings</h3>
            <div className="stat-value">{analytics?.totalBookings || 0}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <AlertTriangle className="text-red-500" />
          </div>
          <div className="stat-content">
            <h3>Emergency Bookings</h3>
            <div className="stat-value">{analytics?.emergencyBookings || 0}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <DollarSign className="text-green-500" />
          </div>
          <div className="stat-content">
            <h3>Monthly Revenue</h3>
            <div className="stat-value">₹{analytics?.monthlyRevenue || 0}</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">
            <TrendingUp className="text-blue-500" />
          </div>
          <div className="stat-content">
            <h3>Emergency Rate</h3>
            <div className="stat-value">
              {analytics?.totalBookings ? 
                ((analytics.emergencyBookings / analytics.totalBookings) * 100).toFixed(1) : 0}%
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="provider-stats">
          <h2>Provider Status Distribution</h2>
          <div className="provider-status-grid">
            {analytics?.providerStats?.map((stat) => (
              <div key={stat._id} className="status-card">
                <h4>{stat._id?.replace('_', ' ').toUpperCase()}</h4>
                <div className="status-count">{stat.count}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="emergency-monitoring">
          <h2>Emergency Usage Monitoring</h2>
          <div className="alert alert-warning">
            <AlertTriangle size={20} />
            <p>Users with 3+ emergency requests this month (potential misuse)</p>
          </div>
          
          {emergencyMonitoring.length === 0 ? (
            <div className="empty-state">
              <p>No emergency misuse detected</p>
            </div>
          ) : (
            <div className="monitoring-list">
              {emergencyMonitoring.map((item, index) => (
                <div key={index} className="monitoring-card">
                  <div className="user-info">
                    <h4>{item.customer?.[0]?.name || 'Unknown User'}</h4>
                    <p>{item.customer?.[0]?.email}</p>
                  </div>
                  <div className="usage-stats">
                    <div className="stat">
                      <span>Emergency Requests:</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="stat">
                      <span>Total Fees:</span>
                      <strong>₹{item.totalFees}</strong>
                    </div>
                    <div className="stat">
                      <span>Month/Year:</span>
                      <strong>{item._id.month}/{item._id.year}</strong>
                    </div>
                  </div>
                  <div className="actions">
                    <button className="btn-warning">Review Account</button>
                    <button className="btn-danger">Block User</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="quick-actions">
          <h2>Management Actions</h2>
          <div className="action-grid">
            <a href="/admin/users" className="action-card">
              <Users size={32} />
              <h3>Manage Users</h3>
              <p>View, block, and manage user accounts</p>
            </a>
            
            <a href="/admin/providers" className="action-card">
              <UserCheck size={32} />
              <h3>Provider Management</h3>
              <p>Approve, verify, and manage provider lifecycle</p>
            </a>
            
            <a href="/admin/bookings" className="action-card">
              <Calendar size={32} />
              <h3>Booking Monitoring</h3>
              <p>Monitor bookings and emergency requests</p>
            </a>
            
            <a href="/admin/disputes" className="action-card">
              <AlertTriangle size={32} />
              <h3>Dispute Resolution</h3>
              <p>Handle customer complaints and disputes</p>
            </a>
            
            <a href="/admin/database" className="action-card">
              <Database size={32} />
              <h3>Database Management</h3>
              <p>View collections and export data</p>
            </a>
          </div>
        </div>

        <div className="system-alerts">
          <h2>System Alerts</h2>
          <div className="alerts-list">
            <div className="alert alert-info">
              <AlertTriangle size={20} />
              <div>
                <h4>System Status: Normal</h4>
                <p>All services are operating normally</p>
              </div>
            </div>
            
            {analytics?.emergencyBookings > 10 && (
              <div className="alert alert-warning">
                <AlertTriangle size={20} />
                <div>
                  <h4>High Emergency Volume</h4>
                  <p>Emergency bookings are above normal threshold this month</p>
                </div>
              </div>
            )}
            
            {analytics?.providerStats?.find(s => s._id === 'new')?.count > 5 && (
              <div className="alert alert-info">
                <UserCheck size={20} />
                <div>
                  <h4>Pending Provider Approvals</h4>
                  <p>Multiple providers awaiting verification</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;