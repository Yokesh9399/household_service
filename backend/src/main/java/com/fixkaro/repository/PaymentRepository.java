package com.fixkaro.repository;

import com.fixkaro.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByBookingId(Long bookingId);
    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);
    boolean existsByBookingIdAndPaymentStatus(Long bookingId, com.fixkaro.entity.Booking.PaymentStatus status);
}
