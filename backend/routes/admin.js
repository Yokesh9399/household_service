const express = require('express');
const User = require('../models/User');
const Booking = require('../models/Booking');
const AuditLog = require('../models/AuditLog');
const { auth, authorize } = require('../middleware/auth');
const prisma = require('../lib/prisma');

const router = express.Router();

// Get dashboard analytics
router.get('/analytics', auth, authorize('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalProviders = await User.countDocuments({ role: 'provider' });
    const totalBookings = await Booking.countDocuments();
    const emergencyBookings = await Booking.countDocuments({ isEmergency: true });
    
    const monthlyRevenue = await Booking.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } }
    ]);

    const providerStats = await User.aggregate([
      { $match: { role: 'provider' } },
      { $group: {
        _id: '$providerStatus',
        count: { $sum: 1 }
      }}
    ]);

    res.json({
      totalUsers,
      totalProviders,
      totalBookings,
      emergencyBookings,
      monthlyRevenue: monthlyRevenue[0]?.total || 0,
      providerStats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all users
router.get('/users', auth, authorize('admin'), async (req, res) => {
  try {
    const { role, status, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (role) query.role = role;
    if (status) query.providerStatus = status;

    const users = await User.find(query)
      .select('-password -otp')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Block/Unblock user
router.patch('/users/:id/block', auth, authorize('admin'), async (req, res) => {
  try {
    const { isBlocked } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked },
      { new: true }
    ).select('-password');

    res.json({ message: `User ${isBlocked ? 'blocked' : 'unblocked'} successfully`, user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Approve/Reject provider KYC
router.patch('/providers/:id/kyc', auth, authorize('admin'), async (req, res) => {
  try {
    const { status, documentIndex } = req.body;
    const provider = await User.findById(req.params.id);

    if (!provider || provider.role !== 'provider') {
      return res.status(404).json({ message: 'Provider not found' });
    }

    if (documentIndex !== undefined) {
      provider.kycDocuments[documentIndex].status = status;
    }

    // Update provider status based on KYC approval
    if (status === 'approved') {
      const allApproved = provider.kycDocuments.every(doc => doc.status === 'approved');
      if (allApproved && provider.providerStatus === 'new') {
        provider.providerStatus = 'under_observation';
      }
    }

    await provider.save();
    res.json({ message: 'KYC status updated successfully', provider });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update provider status
router.patch('/providers/:id/status', auth, authorize('admin'), async (req, res) => {
  try {
    const { providerStatus } = req.body;
    const provider = await User.findByIdAndUpdate(
      req.params.id,
      { 
        providerStatus,
        emergencyEligible: providerStatus === 'emergency_eligible'
      },
      { new: true }
    );

    res.json({ message: 'Provider status updated successfully', provider });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all bookings
router.get('/bookings', auth, authorize('admin'), async (req, res) => {
  try {
    const { status, priority, page = 1, limit = 20 } = req.query;
    const query = {};
    
    if (status) query.status = status;
    if (priority) query.priority = priority;

    const bookings = await Booking.find(query)
      .populate('customer', 'name email phone')
      .populate('provider', 'name email phone averageRating')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Booking.countDocuments(query);

    res.json({
      bookings,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reassign booking
router.patch('/bookings/:id/reassign', auth, authorize('admin'), async (req, res) => {
  try {
    const { providerId } = req.body;
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Release current provider
    if (booking.provider) {
      await User.findByIdAndUpdate(booking.provider, { currentJob: null });
    }

    // Assign new provider
    booking.provider = providerId;
    booking.status = 'assigned';
    booking.assignedAt = new Date();
    await booking.save();

    await User.findByIdAndUpdate(providerId, { currentJob: booking._id });

    res.json({ message: 'Booking reassigned successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get audit logs
router.get('/audit-logs', auth, authorize('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 50, userId, action } = req.query;
    const query = {};
    
    if (userId) query.userId = userId;
    if (action) query.action = action;

    const logs = await AuditLog.find(query)
      .populate('userId', 'name email role')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ timestamp: -1 });

    const total = await AuditLog.countDocuments(query);

    res.json({
      logs,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Emergency usage monitoring
router.get('/emergency-monitoring', auth, authorize('admin'), async (req, res) => {
  try {
    const emergencyStats = await Booking.aggregate([
      { $match: { isEmergency: true } },
      { $group: {
        _id: {
          customer: '$customer',
          month: { $month: '$createdAt' },
          year: { $year: '$createdAt' }
        },
        count: { $sum: 1 },
        totalFees: { $sum: '$emergencyFee' }
      }},
      { $match: { count: { $gte: 3 } } },
      { $lookup: {
        from: 'users',
        localField: '_id.customer',
        foreignField: '_id',
        as: 'customer'
      }},
      { $sort: { count: -1 } }
    ]);

    res.json(emergencyStats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- Database Management Routes ---

router.get('/database/stats', auth, authorize('admin'), async (req, res) => {
  try {
    const userCount = await prisma.user.count();
    const bookingCount = await prisma.booking.count();
    const kycCount = await prisma.kycDocument.count();
    const auditCount = await prisma.auditLog.count();
    
    // Postgres specific raw query for getting DB size
    let dbSize = 'Unknown';
    try {
      const sizeQuery = await prisma.$queryRaw`SELECT pg_size_pretty(pg_database_size(current_database())) as size`;
      if (sizeQuery && sizeQuery[0]) {
        dbSize = sizeQuery[0].size;
      }
    } catch(err) {
      console.error("Could not fetch db size", err);
    }
    
    res.json({
      totalDocuments: userCount + bookingCount + kycCount + auditCount,
      size: dbSize
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/database/collections', auth, authorize('admin'), async (req, res) => {
  try {
    res.json([
      { name: 'users', count: await prisma.user.count() },
      { name: 'bookings', count: await prisma.booking.count() },
      { name: 'kycdocuments', count: await prisma.kycDocument.count() },
      { name: 'auditlogs', count: await prisma.auditLog.count() }
    ]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/database/collections/:name', auth, authorize('admin'), async (req, res) => {
  try {
    const modelMap = {
      users: prisma.user,
      bookings: prisma.booking,
      kycdocuments: prisma.kycDocument,
      auditlogs: prisma.auditLog
    };
    
    const model = modelMap[req.params.name.toLowerCase()];
    if (!model) return res.status(404).json({ message: 'Collection not found' });
    
    const data = await model.findMany({ take: 100 });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/database/export/:name', auth, authorize('admin'), async (req, res) => {
  try {
    const modelMap = {
      users: prisma.user,
      bookings: prisma.booking,
      kycdocuments: prisma.kycDocument,
      auditlogs: prisma.auditLog
    };
    
    const model = modelMap[req.params.name.toLowerCase()];
    if (!model) return res.status(404).json({ message: 'Collection not found' });
    
    const data = await model.findMany();
    res.setHeader('Content-disposition', `attachment; filename=${req.params.name}_export.json`);
    res.setHeader('Content-type', 'application/json');
    res.send(JSON.stringify(data, null, 2));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;