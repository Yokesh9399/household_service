package com.fixkaro.service;

import com.fixkaro.dto.request.UserRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.entity.AuditLog;
import com.fixkaro.entity.Booking;
import com.fixkaro.entity.KycDocument;
import com.fixkaro.entity.User;
import com.fixkaro.exception.BadRequestException;
import com.fixkaro.exception.ResourceNotFoundException;
import com.fixkaro.repository.AuditLogRepository;
import com.fixkaro.repository.BookingRepository;
import com.fixkaro.repository.KycDocumentRepository;
import com.fixkaro.repository.UserRepository;
import com.fixkaro.util.SecurityUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final KycDocumentRepository kycDocumentRepository;
    private final AuditLogRepository auditLogRepository;
    private final SecurityUtils securityUtils;

    public AdminService(UserRepository userRepository, BookingRepository bookingRepository,
                        KycDocumentRepository kycDocumentRepository, AuditLogRepository auditLogRepository,
                        SecurityUtils securityUtils) {
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.kycDocumentRepository = kycDocumentRepository;
        this.auditLogRepository = auditLogRepository;
        this.securityUtils = securityUtils;
    }

    public AdminDashboardResponse getDashboard() {
        AdminDashboardResponse r = new AdminDashboardResponse();
        r.setTotalUsers(userRepository.count());
        r.setTotalProviders(userRepository.findByRole(User.Role.PROVIDER).size());
        r.setTotalBookings(bookingRepository.count());
        r.setPendingBookings(bookingRepository.countByStatus(Booking.Status.PENDING));
        r.setCompletedBookings(bookingRepository.countByStatus(Booking.Status.COMPLETED));
        r.setTotalRevenue(bookingRepository.sumTotalRevenue());
        r.setActiveProviders(userRepository.findByRole(User.Role.PROVIDER).stream()
                .filter(p -> p.getProviderStatus() == User.ProviderStatus.VERIFIED
                        || p.getProviderStatus() == User.ProviderStatus.EMERGENCY_ELIGIBLE)
                .count());
        return r;
    }

    public Map<String, Object> getUsers(String role) {
        List<User> users;
        if (role != null && !role.isBlank()) {
            try {
                users = userRepository.findByRole(User.Role.valueOf(role.toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid role: " + role);
            }
        } else {
            users = userRepository.findAll();
        }
        return Map.of("users", users.stream().map(UserResponse::from).collect(Collectors.toList()));
    }

    public Map<String, Object> getBookings(int page, int size) {
        var bookings = bookingRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
        return Map.of(
                "bookings", bookings.getContent().stream().map(BookingResponse::from).collect(Collectors.toList()),
                "total", bookings.getTotalElements(),
                "page", page,
                "size", size
        );
    }

    @Transactional
    public UserResponse toggleUserStatus(Long userId, AdminUserStatusRequest req, String ipAddress) {
        User admin = securityUtils.getCurrentUser();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean block = Boolean.TRUE.equals(req.getIsBlocked());
        user.setActive(!block);
        userRepository.save(user);

        audit(admin, block ? "BLOCK_USER" : "UNBLOCK_USER",
                "User " + user.getEmail() + " " + (block ? "blocked" : "unblocked"), ipAddress);

        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateProviderStatus(Long providerId, String action,
                                              AdminProviderStatusRequest req, String ipAddress) {
        User admin = securityUtils.getCurrentUser();
        User provider = userRepository.findById(providerId)
                .orElseThrow(() -> new ResourceNotFoundException("Provider not found"));

        if (provider.getRole() != User.Role.PROVIDER) {
            throw new BadRequestException("User is not a provider");
        }

        switch (action.toLowerCase()) {
            case "approve" -> provider.setProviderStatus(User.ProviderStatus.UNDER_OBSERVATION);
            case "reject" -> { provider.setProviderStatus(User.ProviderStatus.REJECTED); provider.setActive(false); }
            case "verify" -> provider.setProviderStatus(User.ProviderStatus.VERIFIED);
            case "emergency-eligible" -> {
                provider.setProviderStatus(User.ProviderStatus.EMERGENCY_ELIGIBLE);
                provider.setEmergencyEligible(true);
            }
            case "suspend" -> { provider.setProviderStatus(User.ProviderStatus.SUSPENDED); provider.setActive(false); }
            default -> throw new BadRequestException("Unknown action: " + action);
        }

        userRepository.save(provider);
        audit(admin, "PROVIDER_STATUS_UPDATE",
                "Provider " + provider.getEmail() + " action: " + action, ipAddress);

        return UserResponse.from(provider);
    }

    @Transactional
    public KycDocumentResponse updateKycStatus(Long docId, String status,
                                                String rejectionReason, String ipAddress) {
        User admin = securityUtils.getCurrentUser();
        KycDocument doc = kycDocumentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("KYC document not found"));

        KycDocument.VerificationStatus vs;
        try {
            vs = KycDocument.VerificationStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid status: " + status);
        }

        doc.setVerificationStatus(vs);
        if (vs == KycDocument.VerificationStatus.REJECTED) {
            doc.setRejectionReason(rejectionReason);
        }
        kycDocumentRepository.save(doc);

        audit(admin, "KYC_STATUS_UPDATE", "KYC doc " + docId + " set to " + status, ipAddress);

        return KycDocumentResponse.from(doc);
    }

    public List<Map<String, Object>> getAuditLogs(int page, int size) {
        return auditLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .getContent().stream()
                .map(log -> Map.<String, Object>of(
                        "id", log.getId(),
                        "admin", log.getAdmin().getEmail(),
                        "action", log.getAction(),
                        "details", log.getDetails() != null ? log.getDetails() : "",
                        "ipAddress", log.getIpAddress() != null ? log.getIpAddress() : "",
                        "createdAt", log.getCreatedAt()
                ))
                .collect(Collectors.toList());
    }

    private void audit(User admin, String action, String details, String ipAddress) {
        AuditLog log = new AuditLog();
        log.setAdmin(admin);
        log.setAction(action);
        log.setDetails(details);
        log.setIpAddress(ipAddress);
        auditLogRepository.save(log);
    }
}
