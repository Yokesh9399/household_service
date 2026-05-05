import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, UserCheck, UserX, Shield } from 'lucide-react';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/admin/users');
      setUsers(Array.isArray(response.data.users) ? response.data.users : []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleBlockUser = async (userId, isBlocked) => {
    try {
      await axios.patch(`/api/admin/users/${userId}/block`, { isBlocked: !isBlocked });
      alert(`User ${!isBlocked ? 'blocked' : 'unblocked'} successfully!`);
      fetchUsers();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update user status');
    }
  };

  const filteredUsers = users.filter(user => {
    if (filter === 'all') return true;
    return user.role === filter;
  });

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin': return <Shield className="text-red-500" size={20} />;
      case 'provider': return <UserCheck className="text-blue-500" size={20} />;
      case 'customer': return <Users className="text-green-500" size={20} />;
      default: return <Users size={20} />;
    }
  };

  if (loading) return <div className="loading">Loading users...</div>;

  return (
    <div className="user-management">
      <div className="page-header">
        <h1>User Management</h1>
        <p>Manage all system users</p>
      </div>

      <div className="filters">
        <button 
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          All ({users.length})
        </button>
        <button 
          className={filter === 'customer' ? 'active' : ''}
          onClick={() => setFilter('customer')}
        >
          Customers
        </button>
        <button 
          className={filter === 'provider' ? 'active' : ''}
          onClick={() => setFilter('provider')}
        >
          Providers
        </button>
        <button 
          className={filter === 'admin' ? 'active' : ''}
          onClick={() => setFilter('admin')}
        >
          Admins
        </button>
      </div>

      {filteredUsers.length === 0 ? (
        <div className="empty-state">
          <p>No users found</p>
        </div>
      ) : (
        <div className="users-table">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user._id}>
                  <td>
                    <div className="user-info">
                      {getRoleIcon(user.role)}
                      <div>
                        <div className="name">{user.name}</div>
                        <div className="email">{user.email}</div>
                        <div className="phone">{user.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`role-badge ${user.role}`}>
                      {user.role}
                    </span>
                    {user.role === 'provider' && (
                      <div className="provider-status">
                        {user.providerStatus?.replace('_', ' ')}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="status-indicators">
                      <span className={`status ${user.isVerified ? 'verified' : 'unverified'}`}>
                        {user.isVerified ? 'Verified' : 'Unverified'}
                      </span>
                      <span className={`status ${user.isBlocked ? 'blocked' : 'active'}`}>
                        {user.isBlocked ? 'Blocked' : 'Active'}
                      </span>
                    </div>
                  </td>
                  <td>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="actions">
                      <button
                        onClick={() => toggleBlockUser(user._id, user.isBlocked)}
                        className={user.isBlocked ? 'btn-success' : 'btn-danger'}
                      >
                        {user.isBlocked ? (
                          <>
                            <UserCheck size={16} />
                            Unblock
                          </>
                        ) : (
                          <>
                            <UserX size={16} />
                            Block
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default UserManagement;