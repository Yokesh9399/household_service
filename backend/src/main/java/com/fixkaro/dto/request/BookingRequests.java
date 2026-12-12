package com.fixkaro.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public class BookingRequests {

    public static class CreateBookingRequest {
        @NotBlank private String serviceCategory;
        @NotBlank private String priority;
        @NotBlank private String scheduledDate;
        @NotBlank private String timeSlot;
        @NotBlank private String serviceAddress;
        @NotBlank private String description;
        private BigDecimal basePrice;
        private String emergencyCategory;
        private Object emergencyAnswers;
        private Object emergencyProof;

        public String getServiceCategory() { return serviceCategory; }
        public void setServiceCategory(String serviceCategory) { this.serviceCategory = serviceCategory; }
        public String getPriority() { return priority; }
        public void setPriority(String priority) { this.priority = priority; }
        public String getScheduledDate() { return scheduledDate; }
        public void setScheduledDate(String scheduledDate) { this.scheduledDate = scheduledDate; }
        public String getTimeSlot() { return timeSlot; }
        public void setTimeSlot(String timeSlot) { this.timeSlot = timeSlot; }
        public String getServiceAddress() { return serviceAddress; }
        public void setServiceAddress(String serviceAddress) { this.serviceAddress = serviceAddress; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public BigDecimal getBasePrice() { return basePrice; }
        public void setBasePrice(BigDecimal basePrice) { this.basePrice = basePrice; }
        public String getEmergencyCategory() { return emergencyCategory; }
        public void setEmergencyCategory(String emergencyCategory) { this.emergencyCategory = emergencyCategory; }
        public Object getEmergencyAnswers() { return emergencyAnswers; }
        public void setEmergencyAnswers(Object emergencyAnswers) { this.emergencyAnswers = emergencyAnswers; }
        public Object getEmergencyProof() { return emergencyProof; }
        public void setEmergencyProof(Object emergencyProof) { this.emergencyProof = emergencyProof; }
    }

    public static class RateBookingRequest {
        @NotNull private Integer rating;
        private String review;

        public Integer getRating() { return rating; }
        public void setRating(Integer rating) { this.rating = rating; }
        public String getReview() { return review; }
        public void setReview(String review) { this.review = review; }
    }

    public static class StartJobRequest {
        @NotBlank private String otp;

        public String getOtp() { return otp; }
        public void setOtp(String otp) { this.otp = otp; }
    }

    public static class CompleteJobRequest {
        private Object workProof;

        public Object getWorkProof() { return workProof; }
        public void setWorkProof(Object workProof) { this.workProof = workProof; }
    }
}
