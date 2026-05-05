const express = require('express');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Emergency categories and validation
const EMERGENCY_CATEGORIES = [
  'water_leak', 'electrical_hazard', 'gas_leak', 'security_breach', 'heating_failure'
];

const EMERGENCY_QUESTIONS = {
  water_leak: ['Is water actively flooding?', 'Is electrical equipment at risk?'],
  electrical_hazard: ['Are there sparks or burning smells?', 'Is power completely out?'],
  gas_leak: ['Can you smell gas?', 'Have you turned off the main valve?'],
  security_breach: ['Is entry point damaged?', 'Are you currently safe?'],
  heating_failure: ['Is temperature below 50°F?', 'Are pipes at risk of freezing?']
};

// Create booking
router.post('/', auth, authorize('customer'), async (req, res) => {
  try {
    console.log('Received booking request:', req.body);
    
    const {
      serviceCategory,
      priority,
      scheduledDate,
      timeSlot,
      serviceAddress,
      description,
      emergencyAnswers,
      emergencyProof,
      basePrice = 100
    } = req.body;

    // Validate required fields
    if (!serviceCategory || !priority || !scheduledDate || !timeSlot || !serviceAddress || !description) {
      return res.status(400).json({ message: 'All required fields must be provided' });
    }

    const customer = await User.findById(req.user._id);
    
    // Emergency validation for Critical priority
    if (priority === 'critical') {
      // Check monthly emergency limit (max 3 per month)
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      
      if (customer.lastEmergencyReset < monthStart) {
        customer.emergencyUsageCount = 0;
        customer.lastEmergencyReset = new Date();
      }
      
      if (customer.emergencyUsageCount >= 3) {
        return res.status(400).json({ message: 'Monthly emergency limit exceeded' });
      }

      if (!emergencyAnswers || !emergencyProof || emergencyProof.length === 0) {
        return res.status(400).json({ message: 'Emergency proof and answers required' });
      }

      customer.emergencyUsageCount += 1;
      await customer.save();
    }

    const emergencyFee = priority === 'critical' ? 50 : 0;
    const totalPrice = basePrice + emergencyFee;

    const booking = new Booking({
      customer: req.user._id,
      serviceCategory,
      priority,
      scheduledDate,
      timeSlot,
      serviceAddress,
      description,
      isEmergency: priority === 'critical',
      emergencyProof: priority === 'critical' ? emergencyProof : [],
      emergencyCategory: priority === 'critical' ? req.body.emergencyCategory : undefined,
      emergencyFee,
      basePrice,
      totalPrice,
      status: 'pending_payment',   // moves to 'pending' after payment verified
      paymentStatus: 'pending',
      startOTP: Math.floor(1000 + Math.random() * 9000).toString()
    });

    await booking.save();

    // NOTE: auto-assign happens AFTER payment is verified (routes/payments.js)
    console.log('Booking created (awaiting payment):', booking._id);
    res.status(201).json({
      ...booking.toObject(),
      message: 'Booking created. Please complete payment to confirm.'
    });
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get customer bookings
router.get('/my-bookings', auth, authorize('customer'), async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate('provider', 'name phone averageRating')
      .sort({ createdAt: -1 });

    // Include startOTP for 'assigned' bookings so customer can give it to provider
    const bookingsWithOTP = bookings.map(b => {
      const obj = b.toObject();
      if (b.status !== 'assigned') {
        delete obj.startOTP; // only send it when actually needed to start the job
      }
      return obj;
    });

    res.json(bookingsWithOTP);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get available jobs for providers
router.get('/available', auth, authorize('provider'), async (req, res) => {
  try {
    const provider = await User.findById(req.user._id);
    
    // Check if provider has active job
    if (provider.currentJob) {
      return res.json([]);
    }

    let query = {
      status: 'pending',       // only paid & confirmed bookings
      provider: { $exists: false }
    };

    // Restrict emergency jobs based on provider eligibility
    if (!provider.emergencyEligible) {
      query.isEmergency = false;
    }

    const jobs = await Booking.find(query)
      .populate('customer', 'name phone address')
      .sort({ priority: -1, createdAt: 1 });

    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Accept job
router.post('/:id/accept', auth, authorize('provider'), async (req, res) => {
  try {
    const { addDebugOTP } = require('./debug');
    const provider = await User.findById(req.user._id);
    
    if (provider.currentJob) {
      return res.status(400).json({ message: 'You already have an active job' });
    }

    const booking = await Booking.findById(req.params.id).populate('customer', 'name email');
    if (!booking || booking.status !== 'pending') {
      return res.status(400).json({ message: 'Job not available' });
    }

    if (booking.isEmergency && !provider.emergencyEligible) {
      return res.status(403).json({ message: 'Not eligible for emergency jobs' });
    }

    booking.provider = req.user._id;
    booking.status = 'assigned';
    booking.assignedAt = new Date();
    await booking.save();

    provider.currentJob = booking._id;
    await provider.save();

    // Add start OTP to debug dashboard
    addDebugOTP(`${booking.customer.email} (Start Job)`, booking.startOTP);

    res.json({ 
      message: 'Job accepted successfully',
      startOTP: booking.startOTP
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Start job
router.post('/:id/start', auth, authorize('provider'), async (req, res) => {
  try {
    const { otp } = req.body;
    const booking = await Booking.findOne({ 
      _id: req.params.id, 
      provider: req.user._id 
    });

    if (!booking || booking.startOTP !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    booking.status = 'in_progress';
    booking.startedAt = new Date();
    await booking.save();

    res.json({ message: 'Job started successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Complete job
router.post('/:id/complete', auth, authorize('provider'), async (req, res) => {
  try {
    const { workProof } = req.body;
    const booking = await Booking.findOne({ 
      _id: req.params.id, 
      provider: req.user._id 
    });

    if (!booking || booking.status !== 'in_progress') {
      return res.status(400).json({ message: 'Invalid job status' });
    }

    booking.status = 'completed';
    booking.completedAt = new Date();
    booking.workProof = workProof || [];
    await booking.save();

    // Update provider stats
    const provider = await User.findById(req.user._id);
    provider.completedJobs += 1;
    provider.currentJob = null;
    
    // Check for emergency eligibility
    if (provider.completedJobs >= 3 && provider.averageRating >= 4.0) {
      provider.emergencyEligible = true;
      if (provider.providerStatus === 'under_observation') {
        provider.providerStatus = 'verified';
      }
    }
    
    await provider.save();

    res.json({ message: 'Job completed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Submit rating and review
router.post('/:id/rate', auth, authorize('customer'), async (req, res) => {
  try {
    const { rating, review } = req.body;
    const booking = await Booking.findOne({ 
      _id: req.params.id, 
      customer: req.user._id,
      status: 'completed'
    });

    if (!booking) {
      return res.status(400).json({ message: 'Booking not found or not completed' });
    }

    booking.rating = rating;
    booking.review = review;
    await booking.save();

    // Update provider rating
    const provider = await User.findById(booking.provider);
    const totalRating = (provider.averageRating * provider.totalRatings) + rating;
    provider.totalRatings += 1;
    provider.averageRating = totalRating / provider.totalRatings;
    
    // Check emergency eligibility
    if (provider.completedJobs >= 3 && provider.averageRating >= 4.0) {
      provider.emergencyEligible = true;
    } else if (provider.averageRating < 4.0) {
      provider.emergencyEligible = false;
    }
    
    await provider.save();

    res.json({ message: 'Rating submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Emergency provider assignment algorithm
async function assignEmergencyProvider(booking) {
  try {
    const eligibleProviders = await User.find({
      role: 'provider',
      emergencyEligible: true,
      currentJob: { $exists: false },
      isBlocked: false,
      skills: booking.serviceCategory
    });

    if (eligibleProviders.length === 0) return;

    // Calculate priority scores
    const scoredProviders = eligibleProviders.map(provider => ({
      provider,
      score: (provider.averageRating * 0.5) + 
             (Math.min(provider.completedJobs / 10, 1) * 0.3) + 
             (Math.random() * 0.2) // Proximity simulation
    }));

    // Sort by score and assign to top provider
    scoredProviders.sort((a, b) => b.score - a.score);
    const selectedProvider = scoredProviders[0].provider;

    booking.provider = selectedProvider._id;
    booking.status = 'assigned';
    booking.assignedAt = new Date();
    await booking.save();

    selectedProvider.currentJob = booking._id;
    await selectedProvider.save();
  } catch (error) {
    console.error('Emergency assignment error:', error);
  }
}

module.exports = router;
module.exports.assignEmergencyProvider = assignEmergencyProvider;