package com.fixkaro.service;

import com.fixkaro.dto.request.BookingRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.entity.Booking;
import com.fixkaro.entity.Notification;
import com.fixkaro.entity.User;
import com.fixkaro.exception.BadRequestException;
import com.fixkaro.exception.ResourceNotFoundException;
import com.fixkaro.exception.UnauthorizedException;
import com.fixkaro.repository.BookingRepository;
import com.fixkaro.repository.NotificationRepository;
import com.fixkaro.repository.UserRepository;
import com.fixkaro.util.SecurityUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int EMERGENCY_MONTHLY_LIMIT = 3;
    private static final BigDecimal EMERGENCY_FEE = new BigDecimal("50.00");

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final SecurityUtils securityUtils;
    private final PasswordEncoder passwordEncoder;

    public BookingService(BookingRepository bookingRepository, UserRepository userRepository,
                          NotificationRepository notificationRepository, SecurityUtils securityUtils,
                          PasswordEncoder passwordEncoder) {
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
        this.securityUtils = securityUtils;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public BookingResponse createBooking(CreateBookingRequest req) {
        User customer = securityUtils.getCurrentUser();
        if (customer.getRole() != User.Role.CUSTOMER) {
            throw new UnauthorizedException("Only customers can create bookings");
        }

        boolean isCritical = "critical".equalsIgnoreCase(req.getPriority());

        if (isCritical) {
            LocalDate startOfMonth = LocalDate.now().withDayOfMonth(1);
            long emergencyCount = bookingRepository.countEmergencyBookingsThisMonth(customer, startOfMonth);
            if (emergencyCount >= EMERGENCY_MONTHLY_LIMIT) {
                throw new BadRequestException("Monthly emergency booking limit (3) reached");
            }
        }

        BigDecimal basePrice = req.getBasePrice() != null ? req.getBasePrice() : new BigDecimal("100.00");
        BigDecimal emergencyFee = isCritical ? EMERGENCY_FEE : BigDecimal.ZERO;

        Booking booking = new Booking();
        booking.setCustomer(customer);
        booking.setServiceCategory(req.getServiceCategory());
        booking.setServiceDescription(req.getDescription());
        booking.setServiceAddress(req.getServiceAddress());
        booking.setScheduledDate(LocalDate.parse(req.getScheduledDate()));
        booking.setTimeSlot(req.getTimeSlot());
        booking.setPriority(Booking.Priority.valueOf(req.getPriority().toUpperCase()));
        booking.setBasePrice(basePrice);
        booking.setEmergencyFee(emergencyFee);
        booking.setTotalPrice(basePrice.add(emergencyFee));
        booking.setEmergency(isCritical);
        booking.setEmergencyCategory(req.getEmergencyCategory());
        booking.setStatus(Booking.Status.PENDING_PAYMENT);

        bookingRepository.save(booking);
        return BookingResponse.from(booking);
    }

    public List<BookingResponse> getMyBookings() {
        User user = securityUtils.getCurrentUser();
        return bookingRepository.findByCustomerOrderByCreatedAtDesc(user)
                .stream().map(BookingResponse::from).collect(Collectors.toList());
    }

    public BookingResponse getBookingById(Long id) {
        User user = securityUtils.getCurrentUser();
        Booking booking = findBooking(id);
        if (user.getRole() == User.Role.CUSTOMER && !booking.getCustomer().getId().equals(user.getId())) {
            throw new UnauthorizedException("Access denied");
        }
        if (user.getRole() == User.Role.PROVIDER &&
            (booking.getProvider() == null || !booking.getProvider().getId().equals(user.getId()))) {
            throw new UnauthorizedException("Access denied");
        }
        return BookingResponse.from(booking);
    }

    @Transactional
    public BookingResponse cancelBooking(Long id) {
        User customer = securityUtils.getCurrentUser();
        Booking booking = findBooking(id);

        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new UnauthorizedException("Access denied");
        }
        if (booking.getStatus() == Booking.Status.IN_PROGRESS || booking.getStatus() == Booking.Status.COMPLETED) {
            throw new BadRequestException("Cannot cancel a booking that is in progress or completed");
        }

        booking.setStatus(Booking.Status.CANCELLED);
        bookingRepository.save(booking);

        if (booking.getProvider() != null) {
            User provider = booking.getProvider();
            if (id.equals(provider.getCurrentJobId())) {
                provider.setCurrentJobId(null);
                userRepository.save(provider);
            }
            sendNotification(provider, "Booking Cancelled",
                    "Booking #" + id + " has been cancelled by the customer", "BOOKING");
        }

        return BookingResponse.from(booking);
    }

    @Transactional
    public BookingResponse rateBooking(Long id, RateBookingRequest req) {
        User customer = securityUtils.getCurrentUser();
        Booking booking = findBooking(id);

        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new UnauthorizedException("Access denied");
        }
        if (booking.getStatus() != Booking.Status.COMPLETED) {
            throw new BadRequestException("Can only rate completed bookings");
        }
        if (booking.getRating() != null) {
            throw new BadRequestException("Booking already rated");
        }
        if (req.getRating() < 1 || req.getRating() > 5) {
            throw new BadRequestException("Rating must be between 1 and 5");
        }

        booking.setRating(req.getRating());
        booking.setReview(req.getReview());
        booking.setRatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        if (booking.getProvider() != null) {
            updateProviderRating(booking.getProvider());
        }

        return BookingResponse.from(booking);
    }

    public List<BookingResponse> getAvailableJobs() {
        return bookingRepository.findAvailableJobs()
                .stream().map(BookingResponse::from).collect(Collectors.toList());
    }

    public List<BookingResponse> getProviderJobs() {
        User provider = securityUtils.getCurrentUser();
        return bookingRepository.findByProviderOrderByCreatedAtDesc(provider)
                .stream().map(BookingResponse::from).collect(Collectors.toList());
    }

    @Transactional
    public BookingResponse acceptJob(Long id) {
        User provider = securityUtils.getCurrentUser();

        if (provider.getRole() != User.Role.PROVIDER) {
            throw new UnauthorizedException("Only providers can accept jobs");
        }
        if (!provider.isActive()) {
            throw new BadRequestException("Account is not active");
        }
        if (provider.getProviderStatus() == null ||
            (provider.getProviderStatus() != User.ProviderStatus.VERIFIED &&
             provider.getProviderStatus() != User.ProviderStatus.EMERGENCY_ELIGIBLE)) {
            throw new BadRequestException("Provider account not verified. Status: " +
                (provider.getProviderStatus() != null ? provider.getProviderStatus() : "null"));
        }
        if (provider.getAvailable() == null || !provider.getAvailable()) {
            throw new BadRequestException("You are currently unavailable");
        }
        if (provider.getCurrentJobId() != null) {
            throw new BadRequestException("You already have an active job");
        }

        Booking booking = findBooking(id);

        if (booking.getStatus() != Booking.Status.PENDING) {
            throw new BadRequestException("This job is no longer available");
        }
        if (booking.getProvider() != null) {
            throw new BadRequestException("This job has already been accepted by another provider");
        }

        String otp = String.format("%04d", RANDOM.nextInt(10000));
        String otpHash = passwordEncoder.encode(otp);

        booking.setProvider(provider);
        booking.setStatus(Booking.Status.ASSIGNED);
        booking.setStartOtpHash(otpHash);
        booking.setStartOtpExpiresAt(LocalDateTime.now().plusHours(24));
        booking.setStartOtpAttempts(0);
        bookingRepository.save(booking);

        provider.setCurrentJobId(id);
        userRepository.save(provider);

        BookingResponse response = BookingResponse.from(booking);
        response.setStartOTP(otp);

        sendNotification(booking.getCustomer(), "Provider Assigned",
                "Provider " + provider.getName() + " assigned. Start OTP: " + otp, "BOOKING");
        sendNotification(provider, "Job Accepted", "You accepted booking #" + id, "BOOKING");

        return response;
    }

    @Transactional
    public BookingResponse startJob(Long id, StartJobRequest req) {
        User provider = securityUtils.getCurrentUser();
        Booking booking = findBooking(id);

        if (booking.getProvider() == null || !booking.getProvider().getId().equals(provider.getId())) {
            throw new UnauthorizedException("You are not assigned to this booking");
        }
        if (booking.getStatus() != Booking.Status.ASSIGNED) {
            throw new BadRequestException("Booking is not in ASSIGNED status");
        }
        if (booking.getStartOtpAttempts() >= 5) {
            throw new BadRequestException("Too many OTP attempts");
        }
        if (booking.getStartOtpExpiresAt() != null && LocalDateTime.now().isAfter(booking.getStartOtpExpiresAt())) {
            throw new BadRequestException("OTP has expired");
        }
        if (!passwordEncoder.matches(req.getOtp(), booking.getStartOtpHash())) {
            booking.setStartOtpAttempts(booking.getStartOtpAttempts() + 1);
            bookingRepository.save(booking);
            throw new BadRequestException("Invalid OTP");
        }

        booking.setStatus(Booking.Status.IN_PROGRESS);
        booking.setStartOtpHash(null);
        bookingRepository.save(booking);

        sendNotification(booking.getCustomer(), "Service Started",
                "Your service has started for booking #" + id, "BOOKING");

        return BookingResponse.from(booking);
    }

    @Transactional
    public BookingResponse completeJob(Long id) {
        User provider = securityUtils.getCurrentUser();
        Booking booking = findBooking(id);

        if (booking.getProvider() == null || !booking.getProvider().getId().equals(provider.getId())) {
            throw new UnauthorizedException("You are not assigned to this booking");
        }
        if (booking.getStatus() != Booking.Status.IN_PROGRESS) {
            throw new BadRequestException("Booking is not IN_PROGRESS");
        }

        booking.setStatus(Booking.Status.COMPLETED);
        bookingRepository.save(booking);

        provider.setCurrentJobId(null);
        provider.setCompletedJobs(provider.getCompletedJobs() + 1);

        if (provider.getProviderStatus() == User.ProviderStatus.UNDER_OBSERVATION
                && provider.getCompletedJobs() >= 3) {
            provider.setProviderStatus(User.ProviderStatus.VERIFIED);
        }
        if (provider.getProviderStatus() == User.ProviderStatus.VERIFIED
                && provider.getCompletedJobs() >= 10
                && provider.getAverageRating() != null
                && provider.getAverageRating() >= 4.0) {
            provider.setProviderStatus(User.ProviderStatus.EMERGENCY_ELIGIBLE);
            provider.setEmergencyEligible(true);
        }

        userRepository.save(provider);

        sendNotification(booking.getCustomer(), "Service Completed",
                "Booking #" + id + " completed. Please rate your experience!", "BOOKING");

        return BookingResponse.from(booking);
    }

    private void updateProviderRating(User provider) {
        List<Booking> ratedJobs = bookingRepository.findByProviderOrderByCreatedAtDesc(provider)
                .stream().filter(b -> b.getRating() != null).collect(Collectors.toList());
        if (!ratedJobs.isEmpty()) {
            double avg = ratedJobs.stream().mapToInt(Booking::getRating).average().orElse(0.0);
            provider.setAverageRating(Math.round(avg * 100.0) / 100.0);
            userRepository.save(provider);
        }
    }

    private void sendNotification(User user, String title, String message, String type) {
        Notification n = new Notification();
        n.setUser(user);
        n.setTitle(title);
        n.setMessage(message);
        n.setNotificationType(type);
        notificationRepository.save(n);
    }

    private Booking findBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + id));
    }
}
