const express = require('express');
const multer = require('multer');
const path = require('path');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { auth } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/profile-pictures/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

const router = express.Router();

// Update profile
router.patch('/profile', auth, async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, address, updatedAt: new Date() },
      { new: true }
    ).select('-password -otp');

    res.json({ message: 'Profile updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload profile picture
router.post('/profile-picture', auth, upload.single('profilePicture'), async (req, res) => {
  try {
    console.log('Profile picture upload request received');
    console.log('User ID:', req.user._id);
    console.log('File:', req.file);
    
    if (!req.file) {
      console.log('No file uploaded');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const profilePictureUrl = `/uploads/profile-pictures/${req.file.filename}`;
    console.log('Profile picture URL:', profilePictureUrl);
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profilePicture: profilePictureUrl, updatedAt: new Date() },
      { new: true }
    ).select('-password -otp');

    console.log('User updated successfully:', user.profilePicture);
    
    res.json({ 
      message: 'Profile picture updated successfully', 
      user,
      profilePicture: profilePictureUrl
    });
  } catch (error) {
    console.error('Profile picture upload error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Test route to check profile picture in database
router.get('/check-profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('name email profilePicture');
    console.log('User profile check:', user);
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user statistics
router.get('/stats', auth, async (req, res) => {
  try {
    if (req.user.role === 'customer') {
      const totalBookings = await Booking.countDocuments({ customer: req.user._id });
      const completedBookings = await Booking.countDocuments({ 
        customer: req.user._id, 
        status: 'completed' 
      });
      const emergencyBookings = await Booking.countDocuments({ 
        customer: req.user._id, 
        isEmergency: true 
      });

      res.json({
        totalBookings,
        completedBookings,
        emergencyBookings,
        emergencyUsageCount: req.user.emergencyUsageCount
      });
    } else if (req.user.role === 'provider') {
      const totalJobs = await Booking.countDocuments({ provider: req.user._id });
      const completedJobs = await Booking.countDocuments({ 
        provider: req.user._id, 
        status: 'completed' 
      });
      
      res.json({
        totalJobs,
        completedJobs,
        averageRating: req.user.averageRating,
        providerStatus: req.user.providerStatus,
        emergencyEligible: req.user.emergencyEligible
      });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;