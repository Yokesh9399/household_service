const express = require('express');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Get provider dashboard data
router.get('/dashboard', auth, authorize('provider'), async (req, res) => {
  try {
    const provider = await User.findById(req.user._id).populate('currentJob');
    const completedJobs = await Booking.countDocuments({ 
      provider: req.user._id, 
      status: 'completed' 
    });
    
    const earnings = await Booking.aggregate([
      { $match: { provider: req.user._id, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } }
    ]);

    const recentJobs = await Booking.find({ provider: req.user._id })
      .populate('customer', 'name phone')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      provider: {
        name: provider.name,
        providerStatus: provider.providerStatus,
        emergencyEligible: provider.emergencyEligible,
        averageRating: provider.averageRating,
        completedJobs: provider.completedJobs
      },
      currentJob: provider.currentJob,
      totalEarnings: earnings[0]?.total || 0,
      recentJobs
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload KYC documents
router.post('/kyc', auth, authorize('provider'), async (req, res) => {
  try {
    const { documents } = req.body; // Array of { type, url }
    
    const provider = await User.findById(req.user._id);
    provider.kycDocuments = documents.map(doc => ({
      type: doc.type,
      url: doc.url,
      status: 'pending'
    }));
    
    await provider.save();
    
    res.json({ message: 'KYC documents uploaded successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update skills
router.patch('/skills', auth, authorize('provider'), async (req, res) => {
  try {
    const { skills } = req.body;
    
    await User.findByIdAndUpdate(req.user._id, { skills });
    
    res.json({ message: 'Skills updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get my jobs
router.get('/jobs', auth, authorize('provider'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = { provider: req.user._id };
    
    if (status) query.status = status;

    const jobs = await Booking.find(query)
      .populate('customer', 'name phone address')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Booking.countDocuments(query);

    res.json({
      jobs,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update location (for emergency assignment)
router.patch('/location', auth, authorize('provider'), async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    
    // In a real app, you'd store this in a separate location collection
    // For now, we'll just acknowledge the update
    
    res.json({ message: 'Location updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get earnings report
router.get('/earnings', auth, authorize('provider'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const query = { 
      provider: req.user._id, 
      status: 'completed' 
    };
    
    if (startDate && endDate) {
      query.completedAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const earnings = await Booking.aggregate([
      { $match: query },
      { $group: {
        _id: {
          month: { $month: '$completedAt' },
          year: { $year: '$completedAt' }
        },
        totalEarnings: { $sum: '$totalPrice' },
        jobCount: { $sum: 1 },
        emergencyJobs: { 
          $sum: { $cond: ['$isEmergency', 1, 0] } 
        }
      }},
      { $sort: { '_id.year': -1, '_id.month': -1 } }
    ]);

    res.json(earnings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;