package com.fixkaro.controller;

import com.fixkaro.dto.request.UserRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.service.AdminService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminDashboardResponse> getDashboard() {
        return ResponseEntity.ok(adminService.getDashboard());
    }

    @GetMapping("/users")
    public ResponseEntity<Map<String, Object>> getUsers(@RequestParam(required = false) String role) {
        return ResponseEntity.ok(adminService.getUsers(role));
    }

    @GetMapping("/bookings")
    public ResponseEntity<Map<String, Object>> getBookings(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int limit) {
        return ResponseEntity.ok(adminService.getBookings(page, limit));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<UserResponse> toggleUserStatus(@PathVariable Long id,
                                                          @RequestBody AdminUserStatusRequest req,
                                                          HttpServletRequest request) {
        return ResponseEntity.ok(adminService.toggleUserStatus(id, req, request.getRemoteAddr()));
    }

    @PatchMapping("/users/{id}/block")
    public ResponseEntity<UserResponse> blockUser(@PathVariable Long id,
                                                   @RequestBody AdminUserStatusRequest req,
                                                   HttpServletRequest request) {
        return ResponseEntity.ok(adminService.toggleUserStatus(id, req, request.getRemoteAddr()));
    }

    @PatchMapping("/providers/{id}/{action}")
    public ResponseEntity<UserResponse> updateProviderStatus(@PathVariable Long id,
                                                              @PathVariable String action,
                                                              @RequestBody(required = false) AdminProviderStatusRequest req,
                                                              HttpServletRequest request) {
        if (req == null) req = new AdminProviderStatusRequest();
        return ResponseEntity.ok(adminService.updateProviderStatus(id, action, req, request.getRemoteAddr()));
    }

    @PatchMapping("/kyc/{docId}")
    public ResponseEntity<KycDocumentResponse> updateKycStatus(@PathVariable Long docId,
                                                                 @RequestParam String status,
                                                                 @RequestParam(required = false) String reason,
                                                                 HttpServletRequest request) {
        return ResponseEntity.ok(adminService.updateKycStatus(docId, status, reason, request.getRemoteAddr()));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<Map<String, Object>>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(adminService.getAuditLogs(page, size));
    }

    @GetMapping("/database/stats")
    public ResponseEntity<Map<String, Object>> getDatabaseStats() {
        AdminDashboardResponse d = adminService.getDashboard();
        return ResponseEntity.ok(Map.of(
                "totalDocuments", d.getTotalBookings() + d.getTotalUsers(),
                "size", "N/A"
        ));
    }

    @GetMapping("/database/collections")
    public ResponseEntity<List<Map<String, Object>>> getCollections() {
        AdminDashboardResponse d = adminService.getDashboard();
        return ResponseEntity.ok(List.of(
                Map.of("name", "users", "count", d.getTotalUsers()),
                Map.of("name", "bookings", "count", d.getTotalBookings()),
                Map.of("name", "providers", "count", d.getTotalProviders())
        ));
    }
}
