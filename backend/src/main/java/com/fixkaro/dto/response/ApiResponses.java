package com.fixkaro.dto.response;

import com.fixkaro.entity.Booking;
import com.fixkaro.entity.KycDocument;
import com.fixkaro.entity.User;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ApiResponses {

    public static class AuthResponse {
        private String token;
        private UserResponse user;
        private boolean requiresOTP;
        private String userId;
        private String otp;

        public String getToken() { return token; }
        public void setToken(String token) { this.token = token; }
        public UserResponse getUser() { return user; }
        public void setUser(UserResponse user) { this.user = user; }
        public boolean isRequiresOTP() { return requiresOTP; }
        public void setRequiresOTP(boolean requiresOTP) { this.requiresOTP = requiresOTP; }
        public String getUserId() { return userId; }
        public void setUserId(String userId) { this.userId = userId; }
        public String getOtp() { return otp; }
        public void setOtp(String otp) { this.otp = otp; }
    }

    public static class UserResponse {
        private Long id;
        private String name;
        private String email;
        private String phone;
        private String role;
        private boolean active;
        private boolean verified;
        private String address;
        private String profilePicture;
        private String providerStatus;
        private List<String> skills;
        private Boolean available;
        private Double averageRating;
        private Integer completedJobs;
        private Boolean emergencyEligible;
        private LocalDateTime createdAt;

        public static UserResponse from(User u) {
            UserResponse r = new UserResponse();
            r.id = u.getId();
            r.name = u.getName();
            r.email = u.getEmail();
            r.phone = u.getPhone();
            r.role = u.getRole().name().toLowerCase();
            r.active = u.isActive();
            r.verified = u.isVerified();
            r.address = u.getAddress();
            r.profilePicture = u.getProfilePicture();
            r.providerStatus = u.getProviderStatus() != null ? u.getProviderStatus().name().toLowerCase() : null;
            r.skills = u.getSkills() != null && !u.getSkills().isBlank()
                    ? List.of(u.getSkills().split(",")) : List.of();
            r.available = u.getAvailable();
            r.averageRating = u.getAverageRating();
            r.completedJobs = u.getCompletedJobs();
            r.emergencyEligible = u.getEmergencyEligible();
            r.createdAt = u.getCreatedAt();
            return r;
        }

        public Long getId() { return id; }
        public String getName() { return name; }
        public String getEmail() { return email; }
        public String getPhone() { return phone; }
        public String getRole() { return role; }
        public boolean isActive() { return active; }
        public boolean isVerified() { return verified; }
        public String getAddress() { return address; }
        public String getProfilePicture() { return profilePicture; }
        public String getProviderStatus() { return providerStatus; }
        public List<String> getSkills() { return skills; }
        public Boolean getAvailable() { return available; }
        public Double getAverageRating() { return averageRating; }
        public Integer getCompletedJobs() { return completedJobs; }
        public Boolean getEmergencyEligible() { return emergencyEligible; }
        public LocalDateTime getCreatedAt() { return createdAt; }
    }

    public static class BookingResponse {
        private Long id;
        private String _id;
        private UserResponse customer;
        private UserResponse provider;
        private String serviceCategory;
        private String serviceDescription;
        private String serviceAddress;
        private LocalDate scheduledDate;
        private String timeSlot;
        private String priority;
        private String status;
        private BigDecimal basePrice;
        private BigDecimal emergencyFee;
        private BigDecimal totalPrice;
        private boolean isEmergency;
        private String emergencyCategory;
        private String paymentStatus;
        private Integer rating;
        private String review;
        private String startOTP;
        private LocalDateTime createdAt;

        public static BookingResponse from(Booking b) {
            BookingResponse r = new BookingResponse();
            r.id = b.getId();
            r._id = String.valueOf(b.getId());
            r.customer = b.getCustomer() != null ? UserResponse.from(b.getCustomer()) : null;
            r.provider = b.getProvider() != null ? UserResponse.from(b.getProvider()) : null;
            r.serviceCategory = b.getServiceCategory();
            r.serviceDescription = b.getServiceDescription();
            r.serviceAddress = b.getServiceAddress();
            r.scheduledDate = b.getScheduledDate();
            r.timeSlot = b.getTimeSlot();
            r.priority = b.getPriority().name().toLowerCase();
            r.status = b.getStatus().name().toLowerCase();
            r.basePrice = b.getBasePrice();
            r.emergencyFee = b.getEmergencyFee();
            r.totalPrice = b.getTotalPrice();
            r.isEmergency = b.isEmergency();
            r.emergencyCategory = b.getEmergencyCategory();
            r.paymentStatus = b.getPaymentStatus().name().toLowerCase();
            r.rating = b.getRating();
            r.review = b.getReview();
            r.createdAt = b.getCreatedAt();
            return r;
        }

        public Long getId() { return id; }
        public String get_id() { return _id; }
        public UserResponse getCustomer() { return customer; }
        public UserResponse getProvider() { return provider; }
        public String getServiceCategory() { return serviceCategory; }
        public String getServiceDescription() { return serviceDescription; }
        public String getServiceAddress() { return serviceAddress; }
        public LocalDate getScheduledDate() { return scheduledDate; }
        public String getTimeSlot() { return timeSlot; }
        public String getPriority() { return priority; }
        public String getStatus() { return status; }
        public BigDecimal getBasePrice() { return basePrice; }
        public BigDecimal getEmergencyFee() { return emergencyFee; }
        public BigDecimal getTotalPrice() { return totalPrice; }
        public boolean isEmergency() { return isEmergency; }
        public String getEmergencyCategory() { return emergencyCategory; }
        public String getPaymentStatus() { return paymentStatus; }
        public Integer getRating() { return rating; }
        public String getReview() { return review; }
        public String getStartOTP() { return startOTP; }
        public void setStartOTP(String startOTP) { this.startOTP = startOTP; }
        public LocalDateTime getCreatedAt() { return createdAt; }
    }

    public static class PaymentOrderResponse {
        private String orderId;
        private Long amount;
        private String currency;
        private String keyId;
        private String customerName;
        private String customerEmail;
        private String customerPhone;
        private boolean devMode;

        public String getOrderId() { return orderId; }
        public void setOrderId(String orderId) { this.orderId = orderId; }
        public Long getAmount() { return amount; }
        public void setAmount(Long amount) { this.amount = amount; }
        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }
        public String getKeyId() { return keyId; }
        public void setKeyId(String keyId) { this.keyId = keyId; }
        public String getCustomerName() { return customerName; }
        public void setCustomerName(String customerName) { this.customerName = customerName; }
        public String getCustomerEmail() { return customerEmail; }
        public void setCustomerEmail(String customerEmail) { this.customerEmail = customerEmail; }
        public String getCustomerPhone() { return customerPhone; }
        public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }
        public boolean isDevMode() { return devMode; }
        public void setDevMode(boolean devMode) { this.devMode = devMode; }
    }

    public static class KycDocumentResponse {
        private Long id;
        private String documentType;
        private String documentUrl;
        private String verificationStatus;
        private String rejectionReason;
        private LocalDateTime createdAt;

        public static KycDocumentResponse from(KycDocument d) {
            KycDocumentResponse r = new KycDocumentResponse();
            r.id = d.getId();
            r.documentType = d.getDocumentType().name().toLowerCase();
            r.documentUrl = d.getDocumentUrl();
            r.verificationStatus = d.getVerificationStatus().name().toLowerCase();
            r.rejectionReason = d.getRejectionReason();
            r.createdAt = d.getCreatedAt();
            return r;
        }

        public Long getId() { return id; }
        public String getDocumentType() { return documentType; }
        public String getDocumentUrl() { return documentUrl; }
        public String getVerificationStatus() { return verificationStatus; }
        public String getRejectionReason() { return rejectionReason; }
        public LocalDateTime getCreatedAt() { return createdAt; }
    }

    public static class AdminDashboardResponse {
        private long totalUsers;
        private long totalProviders;
        private long totalBookings;
        private long pendingBookings;
        private long completedBookings;
        private long emergencyBookings;
        private Double totalRevenue;
        private long activeProviders;

        public long getTotalUsers() { return totalUsers; }
        public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }
        public long getTotalProviders() { return totalProviders; }
        public void setTotalProviders(long totalProviders) { this.totalProviders = totalProviders; }
        public long getTotalBookings() { return totalBookings; }
        public void setTotalBookings(long totalBookings) { this.totalBookings = totalBookings; }
        public long getPendingBookings() { return pendingBookings; }
        public void setPendingBookings(long pendingBookings) { this.pendingBookings = pendingBookings; }
        public long getCompletedBookings() { return completedBookings; }
        public void setCompletedBookings(long completedBookings) { this.completedBookings = completedBookings; }
        public long getEmergencyBookings() { return emergencyBookings; }
        public void setEmergencyBookings(long emergencyBookings) { this.emergencyBookings = emergencyBookings; }
        public Double getTotalRevenue() { return totalRevenue; }
        public void setTotalRevenue(Double totalRevenue) { this.totalRevenue = totalRevenue; }
        public long getActiveProviders() { return activeProviders; }
        public void setActiveProviders(long activeProviders) { this.activeProviders = activeProviders; }
    }

    public static class MessageResponse {
        private String message;

        public MessageResponse() {}
        public MessageResponse(String message) { this.message = message; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }
}
