import React, { useState } from 'react';
import axios from 'axios';
import { Star, X } from 'lucide-react';
import './Modal.css';

const RatingModal = ({ booking, onClose, onRatingSubmitted }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      setError('Please select a star rating');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await axios.post(`/api/bookings/${booking._id}/rate`, { rating, review });
      onRatingSubmitted();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit rating');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card scale-in">
        <button className="modal-close" onClick={onClose}>
          <X size={20} />
        </button>
        
        <div className="modal-header">
          <div className="modal-icon yellow">
            <Star size={28} />
          </div>
          <h2>Rate Provider</h2>
          <p>How was your experience with {booking.provider?.name || 'the provider'}?</p>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="star-rating">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                className={`star-btn ${(hoverRating || rating) >= star ? 'active' : ''}`}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
              >
                <Star size={36} fill={(hoverRating || rating) >= star ? '#eab308' : 'none'} color={(hoverRating || rating) >= star ? '#eab308' : '#d1d5db'} />
              </button>
            ))}
          </div>
          
          <div className="form-group slide-up">
            <label>Write a Review (Optional)</label>
            <textarea
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Tell us what you liked or what could be improved..."
              rows={4}
              className="review-input"
            />
          </div>

          {error && <div className="modal-error slide-up">{error}</div>}

          <div className="modal-actions slide-up">
            <button
              type="submit"
              className="btn-primary full-width"
              disabled={loading || rating === 0}
            >
              {loading ? 'Submitting...' : 'Submit Rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RatingModal;