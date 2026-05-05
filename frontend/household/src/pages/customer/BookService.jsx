import React, { useState } from 'react';
import axios from 'axios';
import { AlertTriangle, Upload, X, CheckCircle } from 'lucide-react';
import PaymentModal from '../../components/PaymentModal';

const BookService = () => {
  const [formData, setFormData] = useState({
    serviceCategory: '',
    priority: 'normal',
    scheduledDate: '',
    timeSlot: '',
    serviceAddress: '',
    description: '',
    basePrice: 100
  });
  
  const [emergencyData, setEmergencyData] = useState({
    category: '',
    answers: {},
    proofFiles: []
  });
  
  const [showEmergencyForm, setShowEmergencyForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingBooking, setPendingBooking] = useState(null);   // booking awaiting payment
  const [showPayment, setShowPayment] = useState(false);        // controls PaymentModal

  const serviceCategories = [
    { value: 'plumbing', label: 'Plumbing' },
    { value: 'electrical', label: 'Electrical' },
    { value: 'cleaning', label: 'Cleaning' },
    { value: 'carpentry', label: 'Carpentry' },
    { value: 'painting', label: 'Painting' },
    { value: 'appliance_repair', label: 'Appliance Repair' }
  ];

  const timeSlots = [
    '9:00 AM - 11:00 AM',
    '11:00 AM - 1:00 PM',
    '1:00 PM - 3:00 PM',
    '3:00 PM - 5:00 PM',
    '5:00 PM - 7:00 PM'
  ];

  const emergencyCategories = [
    { value: 'water_leak', label: 'Water Leak' },
    { value: 'electrical_hazard', label: 'Electrical Hazard' },
    { value: 'gas_leak', label: 'Gas Leak' },
    { value: 'security_breach', label: 'Security Breach' },
    { value: 'heating_failure', label: 'Heating Failure' }
  ];

  const emergencyQuestions = {
    water_leak: [
      'Is water actively flooding?',
      'Is electrical equipment at risk?',
      'Can you access the main water shut-off valve?'
    ],
    electrical_hazard: [
      'Are there sparks or burning smells?',
      'Is power completely out?',
      'Are any outlets or switches hot to touch?'
    ],
    gas_leak: [
      'Can you smell gas?',
      'Have you turned off the main valve?',
      'Are you in a safe location away from the leak?'
    ],
    security_breach: [
      'Is entry point damaged?',
      'Are you currently safe?',
      'Have you contacted authorities if needed?'
    ],
    heating_failure: [
      'Is temperature below 50°F?',
      'Are pipes at risk of freezing?',
      'Do you have alternative heating sources?'
    ]
  };

  const handlePriorityChange = (priority) => {
    setFormData({ ...formData, priority });
    setShowEmergencyForm(priority === 'critical');
    if (priority !== 'critical') {
      setEmergencyData({ category: '', answers: {}, proofFiles: [] });
    }
  };

  const handleEmergencyAnswers = (question, answer) => {
    setEmergencyData({
      ...emergencyData,
      answers: { ...emergencyData.answers, [question]: answer }
    });
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    // In a real app, you'd upload to a file storage service
    const fileUrls = files.map(file => URL.createObjectURL(file));
    setEmergencyData({
      ...emergencyData,
      proofFiles: [...emergencyData.proofFiles, ...fileUrls]
    });
  };

  const removeProofFile = (index) => {
    const newFiles = emergencyData.proofFiles.filter((_, i) => i !== index);
    setEmergencyData({ ...emergencyData, proofFiles: newFiles });
  };

  const validateEmergencyForm = () => {
    if (!emergencyData.category) return 'Please select emergency category';
    
    const questions = emergencyQuestions[emergencyData.category] || [];
    const answeredQuestions = Object.keys(emergencyData.answers).length;
    
    if (answeredQuestions < questions.length) {
      return 'Please answer all emergency questions';
    }
    
    if (emergencyData.proofFiles.length === 0) {
      return 'Please upload proof of emergency (photo/video)';
    }
    
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate emergency form if critical priority
      if (formData.priority === 'critical') {
        const emergencyError = validateEmergencyForm();
        if (emergencyError) {
          setError(emergencyError);
          setLoading(false);
          return;
        }
      }

      const bookingData = {
        serviceCategory: formData.serviceCategory,
        priority: formData.priority,
        scheduledDate: formData.scheduledDate,
        timeSlot: formData.timeSlot,
        serviceAddress: formData.serviceAddress,
        description: formData.description,
        basePrice: formData.basePrice || 100,
        emergencyAnswers: formData.priority === 'critical' ? emergencyData.answers : undefined,
        emergencyProof: formData.priority === 'critical' ? emergencyData.proofFiles : undefined,
        emergencyCategory: formData.priority === 'critical' ? emergencyData.category : undefined
      };

      console.log('Sending booking data:', bookingData);
      const response = await axios.post('/api/bookings', bookingData);
      console.log('Booking response:', response.data);

      // Store the pending booking and open payment modal
      setPendingBooking(response.data);
      setShowPayment(true);
      setLoading(false); // re-enable UI while payment modal is shown
      
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to create booking');
    } finally {
      setLoading(false);
    }
  };

  // Called when payment modal reports success
  const handlePaymentSuccess = (confirmedBooking) => {
    setShowPayment(false);
    setPendingBooking(null);
    setSuccess('🎉 Booking confirmed & payment successful! A provider will be assigned shortly.');
    // Reset form
    setFormData({
      serviceCategory: '',
      priority: 'normal',
      scheduledDate: '',
      timeSlot: '',
      serviceAddress: '',
      description: '',
      basePrice: 100
    });
    setEmergencyData({ category: '', answers: {}, proofFiles: [] });
    setShowEmergencyForm(false);
  };

  // Called when payment modal is dismissed without paying
  const handlePaymentClose = () => {
    setShowPayment(false);
    setSuccess('Booking saved! Complete payment to activate it. Check My Bookings.');
  };

  const getTotalPrice = () => {
    const emergencyFee = formData.priority === 'critical' ? 50 : 0;
    return formData.basePrice + emergencyFee;
  };

  return (
    <div className="book-service">
      <div className="page-header">
        <h1>Book a Service</h1>
        <p>Schedule your household service appointment</p>
      </div>

      <form onSubmit={handleSubmit} className="booking-form">
        <div className="form-section">
          <h2>Service Details</h2>
          
          <div className="form-group">
            <label>Service Category *</label>
            <select
              value={formData.serviceCategory}
              onChange={(e) => setFormData({ ...formData, serviceCategory: e.target.value })}
              required
            >
              <option value="">Select a service</option>
              {serviceCategories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Priority Level *</label>
            <div className="priority-options">
              {['normal', 'high', 'critical'].map(priority => (
                <label key={priority} className="priority-option">
                  <input
                    type="radio"
                    name="priority"
                    value={priority}
                    checked={formData.priority === priority}
                    onChange={(e) => handlePriorityChange(e.target.value)}
                  />
                  <span className={`priority-label ${priority}`}>
                    {priority === 'critical' && <AlertTriangle size={16} />}
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    {priority === 'critical' && <span className="emergency-fee">+₹50 Emergency Fee</span>}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Preferred Date *</label>
              <input
                type="date"
                value={formData.scheduledDate}
                onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Time Slot *</label>
              <select
                value={formData.timeSlot}
                onChange={(e) => setFormData({ ...formData, timeSlot: e.target.value })}
                required
              >
                <option value="">Select time slot</option>
                {timeSlots.map(slot => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Service Address *</label>
            <textarea
              value={formData.serviceAddress}
              onChange={(e) => setFormData({ ...formData, serviceAddress: e.target.value })}
              placeholder="Enter complete address where service is needed"
              required
            />
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the issue or service needed in detail"
              required
            />
          </div>
        </div>

        {showEmergencyForm && (
          <div className="form-section emergency-section">
            <h2>Emergency Verification</h2>
            <div className="emergency-warning">
              <AlertTriangle className="text-red-500" />
              <p>Emergency services are for urgent situations only. Misuse may result in account restrictions.</p>
            </div>

            <div className="form-group">
              <label>Emergency Category *</label>
              <select
                value={emergencyData.category}
                onChange={(e) => setEmergencyData({ ...emergencyData, category: e.target.value })}
                required
              >
                <option value="">Select emergency type</option>
                {emergencyCategories.map(category => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            {emergencyData.category && (
              <div className="emergency-questions">
                <h3>Emergency Assessment</h3>
                {emergencyQuestions[emergencyData.category]?.map((question, index) => (
                  <div key={index} className="question-group">
                    <label>{question}</label>
                    <div className="radio-group">
                      <label>
                        <input
                          type="radio"
                          name={`question-${index}`}
                          value="yes"
                          onChange={() => handleEmergencyAnswers(question, 'yes')}
                        />
                        Yes
                      </label>
                      <label>
                        <input
                          type="radio"
                          name={`question-${index}`}
                          value="no"
                          onChange={() => handleEmergencyAnswers(question, 'no')}
                        />
                        No
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="form-group">
              <label>Upload Proof (Photo/Video) *</label>
              <div className="file-upload">
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  onChange={handleFileUpload}
                  id="proof-upload"
                />
                <label htmlFor="proof-upload" className="upload-btn">
                  <Upload size={20} />
                  Upload Files
                </label>
              </div>
              
              {emergencyData.proofFiles.length > 0 && (
                <div className="uploaded-files">
                  {emergencyData.proofFiles.map((file, index) => (
                    <div key={index} className="file-item">
                      <span>File {index + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeProofFile(index)}
                        className="remove-file"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="form-section">
          <div className="pricing-summary">
            <div className="price-row">
              <span>Base Service Fee:</span>
              <span>₹{formData.basePrice}</span>
            </div>
            {formData.priority === 'critical' && (
              <div className="price-row emergency">
                <span>Emergency Fee:</span>
                <span>₹50</span>
              </div>
            )}
            <div className="price-row total">
              <span>Total:</span>
              <span>₹{getTotalPrice()}</span>
            </div>
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {success && (
          <div className="success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle size={18} /> {success}
          </div>
        )}

        <div className="form-actions">
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Creating Booking...' : 'Book Service & Pay'}
          </button>
        </div>
      </form>

      {/* Payment Modal */}
      {showPayment && pendingBooking && (
        <PaymentModal
          booking={pendingBooking}
          onSuccess={handlePaymentSuccess}
          onClose={handlePaymentClose}
        />
      )}
    </div>
  );
};

export default BookService;