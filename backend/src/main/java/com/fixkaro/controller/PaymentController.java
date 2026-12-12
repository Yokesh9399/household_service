package com.fixkaro.controller;

import com.fixkaro.dto.request.PaymentRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-order")
    public ResponseEntity<PaymentOrderResponse> createOrder(@Valid @RequestBody CreateOrderRequest req) {
        return ResponseEntity.ok(paymentService.createOrder(req));
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verifyPayment(@Valid @RequestBody VerifyPaymentRequest req) {
        return ResponseEntity.ok(paymentService.verifyPayment(req));
    }

    @GetMapping("/{bookingId}")
    public ResponseEntity<PaymentOrderResponse> getPayment(@PathVariable Long bookingId) {
        return ResponseEntity.ok(paymentService.getPaymentByBooking(bookingId));
    }
}
