import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PaymentModal = ({ booking, onSuccess, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [error, setError] = useState('');
  const [step, setStep] = useState('confirm'); // 'confirm' | 'processing' | 'success' | 'failed'

  useEffect(() => {
    if (booking) createOrder();
  }, [booking]);

  const createOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/payments/create-order', {
        bookingId: booking._id
      });
      setOrderData(res.data);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initialize payment');
      setLoading(false);
    }
  };

  const handlePayment = () => {
    if (!orderData) return;

    // ── Dev mode: simulate instant payment ────────────────────────────────
    if (orderData.devMode) {
      setStep('processing');
      setTimeout(async () => {
        try {
          const res = await axios.post('/api/payments/verify', {
            bookingId: booking._id,
            razorpayOrderId: orderData.orderId,
            razorpayPaymentId: 'PAY_DEV_' + Date.now(),
            razorpaySignature: 'dev_signature'
          });
          setStep('success');
          setTimeout(() => onSuccess(res.data.booking || booking), 1500);
        } catch (err) {
          setStep('failed');
          setError(err.response?.data?.message || 'Payment verification failed');
        }
      }, 1800);
      return;
    }
    // ─────────────────────────────────────────────────────────────────────

    // ── Real Razorpay checkout popup ──────────────────────────────────────
    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'Household Service',
      description: `${booking.serviceCategory} — ${booking.priority} priority`,
      order_id: orderData.orderId,
      prefill: {
        name: orderData.customerName,
        email: orderData.customerEmail,
        contact: orderData.customerPhone
      },
      theme: { color: '#6366f1' },
      handler: async function (response) {
        setStep('processing');
        try {
          const verifyRes = await axios.post('/api/payments/verify', {
            bookingId: booking._id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature
          });
          setStep('success');
          setTimeout(() => onSuccess(verifyRes.data.booking || booking), 1500);
        } catch (err) {
          setStep('failed');
          setError(err.response?.data?.message || 'Payment verification failed');
        }
      },
      modal: {
        ondismiss: () => setStep('confirm')
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  return (
    <>
      {/* ── Backdrop ──────────────────────────────────────────────────────── */}
      <div
        onClick={step === 'confirm' ? onClose : undefined}
        style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)',
          backdropFilter: 'blur(4px)', zIndex: 1000,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}
      >
        {/* ── Modal Card ──────────────────────────────────────────────────── */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            background: '#fff', borderRadius: '16px', padding: '36px',
            width: '100%', maxWidth: '440px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            fontFamily: 'Inter, Arial, sans-serif'
          }}
        >
          {/* ── Loading / Initializing ─────────────────────────────────────── */}
          {loading && (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div className="spinner" style={{ margin: '0 auto 16px' }} />
              <p style={{ color: '#6b7280' }}>Initializing payment…</p>
            </div>
          )}

          {/* ── Error ──────────────────────────────────────────────────────── */}
          {!loading && error && step === 'confirm' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>⚠️</div>
              <p style={{ color: '#ef4444', marginBottom: '20px' }}>{error}</p>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={createOrder} style={btnStyle('#6366f1')}>Retry</button>
                <button onClick={onClose} style={btnStyle('#6b7280')}>Cancel</button>
              </div>
            </div>
          )}

          {/* ── Confirm ────────────────────────────────────────────────────── */}
          {!loading && !error && step === 'confirm' && orderData && (
            <>
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <div style={{ fontSize: '40px', marginBottom: '8px' }}>💳</div>
                <h2 style={{ margin: '0 0 4px', color: '#1e1b4b', fontSize: '20px' }}>Complete Payment</h2>
                <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>
                  Secure payment via Razorpay
                </p>
              </div>

              {/* Order Summary */}
              <div style={{ background: '#f8f8ff', borderRadius: '12px', padding: '18px', marginBottom: '24px' }}>
                <SummaryRow label="Service" value={booking.serviceCategory?.replace('_', ' ')} />
                <SummaryRow label="Priority" value={booking.priority} />
                <SummaryRow label="Date" value={new Date(booking.scheduledDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} />
                <SummaryRow label="Time Slot" value={booking.timeSlot} />
                <div style={{ borderTop: '1px solid #e5e7eb', margin: '12px 0' }} />
                <SummaryRow label="Base Price" value={`₹${booking.basePrice}`} />
                {booking.emergencyFee > 0 && (
                  <SummaryRow label="Emergency Fee" value={`₹${booking.emergencyFee}`} highlight />
                )}
                <SummaryRow
                  label="Total Amount"
                  value={`₹${booking.totalPrice}`}
                  bold
                />
              </div>

              {orderData.devMode && (
                <div style={{ background: '#fef3c7', border: '1px solid #fbbf24', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#92400e' }}>
                  🔧 <strong>Dev Mode:</strong> Razorpay keys not configured. Payment will be simulated.
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px' }}>
                <button onClick={handlePayment} style={btnStyle('#6366f1', true)}>
                  {orderData.devMode ? '💳 Simulate Payment' : `Pay ₹${booking.totalPrice}`}
                </button>
                <button onClick={onClose} style={btnStyle('#6b7280')}>Cancel</button>
              </div>
            </>
          )}

          {/* ── Processing ─────────────────────────────────────────────────── */}
          {step === 'processing' && (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div className="spinner" style={{ margin: '0 auto 16px', borderTopColor: '#6366f1' }} />
              <h3 style={{ color: '#1e1b4b', marginBottom: '8px' }}>Verifying payment…</h3>
              <p style={{ color: '#6b7280', fontSize: '14px' }}>Please wait, this only takes a moment.</p>
            </div>
          )}

          {/* ── Success ────────────────────────────────────────────────────── */}
          {step === 'success' && (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: '56px', marginBottom: '12px' }}>✅</div>
              <h3 style={{ color: '#1e1b4b', marginBottom: '8px' }}>Payment Successful!</h3>
              <p style={{ color: '#6b7280', fontSize: '14px' }}>Your booking is now active and being assigned to a provider.</p>
            </div>
          )}

          {/* ── Failed ─────────────────────────────────────────────────────── */}
          {step === 'failed' && (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: '56px', marginBottom: '12px' }}>❌</div>
              <h3 style={{ color: '#ef4444', marginBottom: '8px' }}>Payment Failed</h3>
              <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px' }}>{error}</p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button onClick={() => { setStep('confirm'); setError(''); }} style={btnStyle('#6366f1')}>Try Again</button>
                <button onClick={onClose} style={btnStyle('#6b7280')}>Close</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

const SummaryRow = ({ label, value, bold, highlight }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
    <span style={{ color: '#6b7280', fontSize: '14px' }}>{label}</span>
    <span style={{
      fontWeight: bold ? '700' : '500',
      fontSize: bold ? '16px' : '14px',
      color: highlight ? '#ef4444' : bold ? '#1e1b4b' : '#374151',
      textTransform: 'capitalize'
    }}>{value}</span>
  </div>
);

const btnStyle = (bg, full = false) => ({
  background: bg,
  color: '#fff',
  border: 'none',
  borderRadius: '8px',
  padding: '12px 0',
  fontSize: '15px',
  fontWeight: '600',
  cursor: 'pointer',
  flex: full ? 1 : undefined,
  width: full ? undefined : '100px',
  transition: 'opacity 0.2s',
});

export default PaymentModal;
