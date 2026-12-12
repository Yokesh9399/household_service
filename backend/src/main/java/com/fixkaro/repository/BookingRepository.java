package com.fixkaro.repository;

import com.fixkaro.entity.Booking;
import com.fixkaro.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByCustomerOrderByCreatedAtDesc(User customer);
    List<Booking> findByProviderOrderByCreatedAtDesc(User provider);

    @Query("SELECT b FROM Booking b WHERE b.status = 'PENDING' ORDER BY b.emergency DESC, b.createdAt ASC")
    List<Booking> findAvailableJobs();

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.customer = :customer " +
           "AND b.emergency = true AND b.scheduledDate >= :startOfMonth")
    long countEmergencyBookingsThisMonth(@Param("customer") User customer,
                                          @Param("startOfMonth") LocalDate startOfMonth);

    Page<Booking> findAllByOrderByCreatedAtDesc(Pageable pageable);

    @Query("SELECT COUNT(b) FROM Booking b WHERE b.status = :status")
    long countByStatus(@Param("status") Booking.Status status);

    @Query("SELECT SUM(b.totalPrice) FROM Booking b WHERE b.paymentStatus = 'PAID'")
    Double sumTotalRevenue();
}
