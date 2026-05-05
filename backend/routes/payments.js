require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const Booking = require('../models/Booking');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Initialize Razorpay instance
const getRazorpay = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || keyId.startsWith('rzp_test_xxx') || !keySecret || keySecret.startsWith('xxx')) {
    return null; // Razorpay not configured
  }

  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

// ─── Create Razorpay Order ────────────────────────────────────────────────────
// Called just before the checkout popup opens
router.post('/create-order', auth, authorize('customer'), async (req, res) => {
  try {
    const { bookingId } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
      paymentStatus: 'pending'
    });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found or already paid' });
    }

    const razorpay = getRazorpay();

    // ── Development / demo mode: return a mock order ──────────────────────────
    if (!razorpay) {
      console.log('[DEV MODE] Razorpay not configured. Simulating payment order.');
      const mockOrderId = `order_DEV_${Date.now()}`;

      booking.razorpayOrderId = mockOrderId;
      await booking.save();

      return res.json({
        orderId: mockOrderId,
        amount: booking.totalPrice * 100,    // paise
        currency: 'INR',
        keyId: 'rzp_test_development',
        customerName: req.user.name,
        customerEmail: req.user.email,
        customerPhone: req.user.phone,
        devMode: true                         // frontend uses this flag
      });
    }
    // ─────────────────────────────────────────────────────────────────────────

    // Amount in paise (1 INR = 100 paise)
    const amountInPaise = Math.round(booking.totalPrice * 100);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `booking_${booking._id}`,
      notes: {
        bookingId: booking._id.toString(),
        customerId: req.user._id.toString(),
        serviceCategory: booking.serviceCategory
      }
    });

    // Persist orderId so we can verify later
    booking.razorpayOrderId = order.id;
    await booking.save();

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhone: req.user.phone
    });
  } catch (error) {
    console.error('Payment order creation error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ─── Verify Payment ──────────────────────────────────────────────────────────
// Called after Razorpay checkout succeeds
router.post('/verify', auth, authorize('customer'), async (req, res) => {
  try {
    const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
      razorpayOrderId
    });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // ── Development / demo mode: skip signature check ─────────────────────────
    if (razorpayOrderId.startsWith('order_DEV_')) {
      booking.paymentStatus = 'paid';
      booking.status = 'pending';             // now visible to providers
      booking.razorpayPaymentId = 'PAY_DEV_' + Date.now();
      booking.razorpaySignature = 'dev_signature';
      booking.paidAt = new Date();
      await booking.save();

      return res.json({
        message: 'Payment verified (dev mode). Your booking is now active!',
        booking
      });
    }
    // ─────────────────────────────────────────────────────────────────────────

    // Verify HMAC signature: orderId + "|" + paymentId signed with key_secret
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (generatedSignature !== razorpaySignature) {
      booking.paymentStatus = 'failed';
      await booking.save();
      return res.status(400).json({ message: 'Payment verification failed. Invalid signature.' });
    }

    // Mark booking as paid and move to the queue for providers
    booking.paymentStatus = 'paid';
    booking.status = 'pending';             // now visible to providers
    booking.razorpayPaymentId = razorpayPaymentId;
    booking.razorpaySignature = razorpaySignature;
    booking.paidAt = new Date();
    await booking.save();

    // Auto-assign emergency provider if needed
    if (booking.isEmergency) {
      const { assignEmergencyProvider } = require('./bookings');
      if (typeof assignEmergencyProvider === 'function') {
        await assignEmergencyProvider(booking);
      }
    }

    res.json({
      message: 'Payment verified successfully! Your booking is now active.',
      booking
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ─── Get Payment Status ───────────────────────────────────────────────────────
router.get('/status/:bookingId', auth, authorize('customer'), async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      customer: req.user._id
    }).select('paymentStatus razorpayOrderId razorpayPaymentId paidAt totalPrice status');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
