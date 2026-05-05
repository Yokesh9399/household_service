const express = require('express');
const User = require('../models/User');
const Booking = require('../models/Booking');

const router = express.Router();

// Store recent OTPs for debugging
let recentOTPs = [];

// Function to add OTP to debug list
const addDebugOTP = (email, otp) => {
  recentOTPs.unshift({
    email,
    otp,
    timestamp: new Date().toISOString()
  });
  // Keep only last 10 OTPs
  if (recentOTPs.length > 10) {
    recentOTPs = recentOTPs.slice(0, 10);
  }
};

// Debug dashboard HTML
router.get('/dashboard', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(10);
    const bookings = await Booking.find().populate('customer', 'name email').sort({ createdAt: -1 }).limit(5);
    
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Debug Dashboard</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
        th { background-color: #f2f2f2; }
        .otp { font-weight: bold; color: #e74c3c; }
        .refresh { background: #3498db; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
      </style>
    </head>
    <body>
      <h1>Household Service Debug Dashboard</h1>
      <a href="/api/debug/dashboard" class="refresh">Refresh</a>
      
      <div class="section">
        <h2>Recent OTPs</h2>
        <table>
          <tr><th>Email</th><th>OTP</th><th>Time</th></tr>
          ${recentOTPs.map(item => `
            <tr>
              <td>${item.email}</td>
              <td class="otp">${item.otp}</td>
              <td>${new Date(item.timestamp).toLocaleString()}</td>
            </tr>
          `).join('')}
        </table>
        ${recentOTPs.length === 0 ? '<p>No recent OTPs</p>' : ''}
      </div>

      <div class="section">
        <h2>Recent Users (Last 10)</h2>
        <table>
          <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Registered</th></tr>
          ${users.map(user => `
            <tr>
              <td>${user.name}</td>
              <td>${user.email}</td>
              <td>${user.role}</td>
              <td>${user.isVerified ? 'Verified' : 'Unverified'} ${user.isBlocked ? '(Blocked)' : ''}</td>
              <td>${new Date(user.createdAt).toLocaleString()}</td>
            </tr>
          `).join('')}
        </table>
      </div>

      <div class="section">
        <h2>Recent Bookings (Last 5)</h2>
        <table>
          <tr><th>Customer</th><th>Service</th><th>Priority</th><th>Status</th><th>Date</th></tr>
          ${bookings.map(booking => `
            <tr>
              <td>${booking.customer?.name || 'Unknown'}</td>
              <td>${booking.serviceCategory}</td>
              <td>${booking.priority}</td>
              <td>${booking.status}</td>
              <td>${new Date(booking.createdAt).toLocaleString()}</td>
            </tr>
          `).join('')}
        </table>
      </div>
    </body>
    </html>
    `;
    
    res.send(html);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get recent OTPs as JSON
router.get('/otps', (req, res) => {
  res.json(recentOTPs);
});

// Generate test OTP for debugging
router.post('/test-otp', (req, res) => {
  const { email } = req.body;
  const testOTP = '123456';
  addDebugOTP(email || 'test@example.com', testOTP);
  res.json({ message: 'Test OTP generated', otp: testOTP });
});

module.exports = { router, addDebugOTP };