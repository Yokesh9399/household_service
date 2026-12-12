package com.fixkaro.service;

import com.fixkaro.dto.request.PaymentRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.entity.Booking;
import com.fixkaro.entity.Payment;
import com.fixkaro.entity.User;
import com.fixkaro.exception.BadRequestException;
import com.fixkaro.exception.ResourceNotFoundException;
import com.fixkaro.exception.UnauthorizedException;
import com.fixkaro.repository.BookingRepository;
import com.fixkaro.repository.PaymentRepository;
import com.fixkaro.util.SecurityUtils;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Map;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final SecurityUtils securityUtils;

    @Value("${razorpay.key-id:}")
    private String razorpayKeyId;

    @Value("${razorpay.key-secret:}")
    private String razorpayKeySecret;

    public PaymentService(BookingRepository bookingRepository, PaymentRepository paymentRepository,
                          SecurityUtils securityUtils) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.securityUtils = securityUtils;
    }

    @Transactional
    public PaymentOrderResponse createOrder(CreateOrderRequest req) {
        User customer = securityUtils.getCurrentUser();
        Booking booking = findBooking(req.getBookingId());

        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new UnauthorizedException("Access denied");
        }
        if (booking.getStatus() != Booking.Status.PENDING_PAYMENT) {
            throw new BadRequestException("Booking is not awaiting payment");
        }
        if (paymentRepository.existsByBookingIdAndPaymentStatus(booking.getId(), Booking.PaymentStatus.PAID)) {
            throw new BadRequestException("Booking already paid");
        }

        boolean devMode = razorpayKeyId == null || razorpayKeyId.isBlank();

        PaymentOrderResponse response = new PaymentOrderResponse();
        response.setDevMode(devMode);
        response.setCustomerName(customer.getName());
        response.setCustomerEmail(customer.getEmail());
        response.setCustomerPhone(customer.getPhone());

        long amountPaise = booking.getTotalPrice().multiply(new BigDecimal("100")).longValue();
        response.setAmount(amountPaise);
        response.setCurrency("INR");

        if (devMode) {
            String devOrderId = "DEV_ORDER_" + booking.getId() + "_" + System.currentTimeMillis();
            response.setOrderId(devOrderId);

            Payment payment = paymentRepository.findByBookingId(booking.getId()).orElse(new Payment());
            payment.setBooking(booking);
            payment.setCustomer(customer);
            payment.setAmount(booking.getTotalPrice());
            payment.setRazorpayOrderId(devOrderId);
            payment.setPaymentStatus(Booking.PaymentStatus.PENDING);
            paymentRepository.save(payment);
        } else {
            try {
                com.razorpay.RazorpayClient razorpay = new com.razorpay.RazorpayClient(razorpayKeyId, razorpayKeySecret);
                JSONObject orderRequest = new JSONObject();
                orderRequest.put("amount", amountPaise);
                orderRequest.put("currency", "INR");
                orderRequest.put("receipt", "booking_" + booking.getId());

                com.razorpay.Order order = razorpay.orders.create(orderRequest);
                String orderId = order.get("id");
                response.setOrderId(orderId);
                response.setKeyId(razorpayKeyId);

                Payment payment = paymentRepository.findByBookingId(booking.getId()).orElse(new Payment());
                payment.setBooking(booking);
                payment.setCustomer(customer);
                payment.setAmount(booking.getTotalPrice());
                payment.setRazorpayOrderId(orderId);
                payment.setPaymentStatus(Booking.PaymentStatus.PENDING);
                paymentRepository.save(payment);
            } catch (Exception e) {
                log.error("Razorpay order creation failed", e);
                throw new BadRequestException("Payment initialization failed: " + e.getMessage());
            }
        }

        return response;
    }

    @Transactional
    public Map<String, Object> verifyPayment(VerifyPaymentRequest req) {
        User customer = securityUtils.getCurrentUser();
        Booking booking = findBooking(req.getBookingId());

        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new UnauthorizedException("Access denied");
        }

        Payment payment = paymentRepository.findByBookingId(booking.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found"));

        if (payment.getPaymentStatus() == Booking.PaymentStatus.PAID) {
            throw new BadRequestException("Payment already verified");
        }

        boolean devMode = razorpayKeyId == null || razorpayKeyId.isBlank();

        if (!devMode) {
            if (!verifySignature(req.getRazorpayOrderId(), req.getRazorpayPaymentId(), req.getRazorpaySignature())) {
                payment.setPaymentStatus(Booking.PaymentStatus.FAILED);
                paymentRepository.save(payment);
                throw new BadRequestException("Payment signature verification failed");
            }
        }

        payment.setRazorpayPaymentId(req.getRazorpayPaymentId());
        payment.setPaymentStatus(Booking.PaymentStatus.PAID);
        paymentRepository.save(payment);

        booking.setStatus(Booking.Status.PENDING);
        booking.setPaymentStatus(Booking.PaymentStatus.PAID);
        bookingRepository.save(booking);

        return Map.of("message", "Payment verified successfully", "booking", BookingResponse.from(booking));
    }

    public PaymentOrderResponse getPaymentByBooking(Long bookingId) {
        User user = securityUtils.getCurrentUser();
        Booking booking = findBooking(bookingId);

        if (user.getRole() == User.Role.CUSTOMER && !booking.getCustomer().getId().equals(user.getId())) {
            throw new UnauthorizedException("Access denied");
        }

        Payment payment = paymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        PaymentOrderResponse r = new PaymentOrderResponse();
        r.setOrderId(payment.getRazorpayOrderId());
        r.setAmount(payment.getAmount().multiply(new BigDecimal("100")).longValue());
        r.setCurrency("INR");
        return r;
    }

    private boolean verifySignature(String orderId, String paymentId, String signature) {
        try {
            String payload = orderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(razorpayKeySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String computed = HexFormat.of().formatHex(hash);
            return computed.equals(signature);
        } catch (Exception e) {
            log.error("Signature verification error", e);
            return false;
        }
    }

    private Booking findBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + id));
    }
}
