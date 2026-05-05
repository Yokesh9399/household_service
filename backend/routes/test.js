const express = require('express');
const User = require('../models/User');
const Booking = require('../models/Booking');

const router = express.Router();

// Test database connection
router.get('/db-test', async (req, res) => {
  try {
    const userCount = await User.countDocuments();
    const bookingCount = await Booking.countDocuments();
    
    res.json({
      message: 'Database connection successful!',
      stats: {
        users: userCount,
        bookings: bookingCount,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      message: 'Database connection failed!',
      error: error.message
    });
  }
});

// Create sample booking for testing
router.post('/create-sample-booking', async (req, res) => {
  try {
    const customer = await User.findOne({ role: 'customer' });
    if (!customer) {
      return res.status(400).json({ message: 'No customer found' });
    }

    const booking = new Booking({
      customer: customer._id,
      serviceCategory: 'plumbing',
      priority: 'normal',
      scheduledDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      timeSlot: '9:00 AM - 11:00 AM',
      serviceAddress: '123 Test Street, Test City',
      description: 'Sample plumbing service for testing',
      basePrice: 100,
      totalPrice: 100,
      startOTP: '1234'
    });

    await booking.save();
    
    res.json({
      message: 'Sample booking created successfully!',
      booking: booking
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to create sample booking',
      error: error.message
    });
  }
});

module.exports = router;