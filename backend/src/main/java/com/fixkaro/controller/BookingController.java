package com.fixkaro.controller;

import com.fixkaro.dto.request.BookingRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody CreateBookingRequest req) {
        return ResponseEntity.ok(bookingService.createBooking(req));
    }

    @GetMapping("/my-bookings")
    public ResponseEntity<List<BookingResponse>> getMyBookings() {
        return ResponseEntity.ok(bookingService.getMyBookings());
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookingResponse> getBooking(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.getBookingById(id));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<BookingResponse> cancelBooking(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.cancelBooking(id));
    }

    @PostMapping("/{id}/rate")
    public ResponseEntity<BookingResponse> rateBooking(@PathVariable Long id,
                                                        @Valid @RequestBody RateBookingRequest req) {
        return ResponseEntity.ok(bookingService.rateBooking(id, req));
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<BookingResponse> acceptJob(@PathVariable Long id) {
        return ResponseEntity.ok(bookingService.acceptJob(id));
    }

    @PostMapping("/{id}/start")
    public ResponseEntity<BookingResponse> startJob(@PathVariable Long id,
                                                     @Valid @RequestBody StartJobRequest req) {
        return ResponseEntity.ok(bookingService.startJob(id, req));
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<BookingResponse> completeJob(@PathVariable Long id,
                                                        @RequestBody(required = false) CompleteJobRequest req) {
        return ResponseEntity.ok(bookingService.completeJob(id));
    }
}
