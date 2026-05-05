import React, { useState } from 'react';
import axios from 'axios';
import { AlertTriangle, Upload, X, Phone, CheckCircle } from 'lucide-react';
import PaymentModal from '../../components/PaymentModal';

const EmergencyService = () => {
  const [formData, setFormData] = useState({
    serviceCategory: '',
    serviceAddress: '',
    description: '',
    basePrice: 100
  });
  
  const [emergencyData, setEmergencyData] = useState({
    category: '',
    answers: {},
    proofFiles: []
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingBooking, setPendingBooking] = useState(null);
  const [showPayment, setShowPayment] = useState(false);

  const serviceCategories = [
    { value: 'plumbing', label: 'Plumbing Emergency' },
    { value: 'electrical', label: 'Electrical Emergency' },
    { value: 'heating', label: 'Heating Emergency' },
    { value: 'security', label: 'Security Emergency' }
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

  const handleEmergencyAnswers = (question, answer) => {
    setEmergencyData({
      ...emergencyData,
      answers: { ...emergencyData.answers, [question]: answer }
    });
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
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
      const emergencyError = validateEmergencyForm();
      if (emergencyError) {
        setError(emergencyError);
        setLoading(false);
        return;
      }

      const bookingData = {
        serviceCategory: formData.serviceCategory,
        priority: 'critical',
        scheduledDate: new Date().toISOString().split('T')[0],
        timeSlot: 'ASAP',
        serviceAddress: formData.serviceAddress,
        description: formData.description,
        basePrice: formData.basePrice,
        emergencyAnswers: emergencyData.answers,
        emergencyProof: emergencyData.proofFiles,
        emergencyCategory: emergencyData.category
      };

      const response = await axios.post('/api/bookings', bookingData);
      
      setPendingBooking(response.data);
      setShowPayment(true);
      
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to submit emergency request');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = (confirmedBooking) => {
    setShowPayment(false);
    setPendingBooking(null);
    setSuccess('Emergency service request and payment successful! A provider will be assigned shortly.');
    
    // Reset form
    setFormData({
      serviceCategory: '',
      serviceAddress: '',
      description: '',
      basePrice: 100
    });
    setEmergencyData({ category: '', answers: {}, proofFiles: [] });
  };

  const handlePaymentClose = () => {
    setShowPayment(false);
    setSuccess('Emergency request saved! Complete payment to activate it. Check My Bookings.');
  };

  return (
    <div className="emergency-service">
      <div className="page-header emergency-header">
        <div className="emergency-icon">
          <AlertTriangle size={48} className="text-red-500" />
        </div>
        <h1>Emergency Service Request</h1>
        <p className="emergency-warning">
          For life-threatening emergencies, call 911 immediately
        </p>
      </div>

      <div className="emergency-info">
        <div className="info-card">
          <h3>Emergency Service Rules</h3>
          <ul>
            <li>Maximum 3 emergency requests per month</li>
            <li>₹50 emergency fee applies</li>
            <li>Proof of emergency required</li>
            <li>Priority assignment to verified providers</li>
            <li>Misuse may result in account restrictions</li>
          </ul>
        </div>
        
        <div className="info-card">
          <h3>Emergency Hotline</h3>
          <div className="hotline">
            <Phone size={20} />
            <span>1-800-EMERGENCY</span>
          </div>
          <p>Available 24/7 for urgent assistance</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="emergency-form">
        <div className="form-section">
          <h2>Emergency Details</h2>
          
          <div className="form-group">
            <label>Service Category *</label>
            <select
              value={formData.serviceCategory}
              onChange={(e) => setFormData({ ...formData, serviceCategory: e.target.value })}
              required
            >
              <option value="">Select emergency service</option>
              {serviceCategories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Emergency Location *</label>
            <textarea
              value={formData.serviceAddress}
              onChange={(e) => setFormData({ ...formData, serviceAddress: e.target.value })}
              placeholder="Enter exact address where emergency service is needed"
              required
            />
          </div>

          <div className="form-group">
            <label>Emergency Description *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe the emergency situation in detail"
              required
            />
          </div>
        </div>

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
            <label>Upload Emergency Proof (Photo/Video) *</label>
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
                Upload Evidence
              </label>
            </div>
            
            {emergencyData.proofFiles.length > 0 && (
              <div className="uploaded-files">
                {emergencyData.proofFiles.map((file, index) => (
                  <div key={index} className="file-item">
                    <span>Evidence {index + 1}</span>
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

        <div className="form-section">
          <div className="pricing-summary emergency-pricing">
            <div className="price-row">
              <span>Base Service Fee:</span>
              <span>₹{formData.basePrice}</span>
            </div>
            <div className="price-row emergency">
              <span>Emergency Fee:</span>
              <span>₹50</span>
            </div>
            <div className="price-row total">
              <span>Total Emergency Cost:</span>
              <span>₹{formData.basePrice + 50}</span>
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
          <button type="submit" disabled={loading} className="btn-emergency">
            <AlertTriangle size={20} />
            {loading ? 'Submitting Emergency Request...' : 'Submit Emergency Request'}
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

export default EmergencyService;