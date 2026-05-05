import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import './Modal.css'; // Shared modal styles

const StartOTPModal = ({ job, onSubmit, onClose }) => {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (otp.length !== 4) {
      setError('Please enter a 4-digit OTP');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      await onSubmit(job._id, otp);
      setLoading(false);
      // Let parent close it on success
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Verification failed');
      setLoading(false);
      setOtp(''); // Clear input on failure
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card bounce-in">
        <button className="modal-close" onClick={onClose}>
          <X size={20} />
        </button>
        
        <div className="modal-header">
          <div className="modal-icon blue">
            <KeyRound size={28} />
          </div>
          <h2>Start Job Verification</h2>
          <p>Please ask the customer for the 4-digit OTP</p>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group text-center">
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="0 0 0 0"
              className="otp-input"
              autoFocus
              required
            />
          </div>

          {error && <div className="modal-error">{error}</div>}

          <div className="modal-actions">
            <button
              type="submit"
              className="btn-primary full-width"
              disabled={loading || otp.length < 4}
            >
              {loading ? 'Verifying...' : 'Verify & Start Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StartOTPModal;
