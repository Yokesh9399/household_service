package com.fixkaro.controller;

import com.fixkaro.dto.request.UserRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.service.BookingService;
import com.fixkaro.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/providers")
public class ProviderController {

    private final UserService userService;
    private final BookingService bookingService;

    public ProviderController(UserService userService, BookingService bookingService) {
        this.userService = userService;
        this.bookingService = bookingService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboard() {
        return ResponseEntity.ok(userService.getProviderDashboard());
    }

    @GetMapping("/profile")
    public ResponseEntity<UserResponse> getProfile() {
        return ResponseEntity.ok(userService.getProfile());
    }

    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        return ResponseEntity.ok(userService.updateProfile(req));
    }

    @GetMapping("/available-jobs")
    public ResponseEntity<List<BookingResponse>> getAvailableJobs() {
        return ResponseEntity.ok(bookingService.getAvailableJobs());
    }

    @GetMapping("/jobs")
    public ResponseEntity<Map<String, Object>> getJobs() {
        return ResponseEntity.ok(Map.of("jobs", bookingService.getProviderJobs()));
    }

    @GetMapping("/job-history")
    public ResponseEntity<List<BookingResponse>> getJobHistory() {
        return ResponseEntity.ok(bookingService.getProviderJobs());
    }

    @PatchMapping("/availability")
    public ResponseEntity<UserResponse> updateAvailability(@RequestBody AvailabilityRequest req) {
        return ResponseEntity.ok(userService.updateAvailability(req));
    }

    @PatchMapping("/skills")
    public ResponseEntity<UserResponse> updateSkills(@Valid @RequestBody UpdateSkillsRequest req) {
        return ResponseEntity.ok(userService.updateSkills(req));
    }

    @PostMapping("/kyc")
    public ResponseEntity<List<KycDocumentResponse>> uploadKyc(@Valid @RequestBody KycUploadRequest req) {
        return ResponseEntity.ok(userService.uploadKyc(req));
    }

    @GetMapping("/kyc")
    public ResponseEntity<List<KycDocumentResponse>> getKyc() {
        return ResponseEntity.ok(userService.getMyKyc());
    }

    @GetMapping("/notifications")
    public ResponseEntity<List<Map<String, Object>>> getNotifications() {
        return ResponseEntity.ok(userService.getNotifications());
    }
}
