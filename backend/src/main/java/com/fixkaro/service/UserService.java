package com.fixkaro.service;

import com.fixkaro.dto.request.UserRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.entity.Booking;
import com.fixkaro.entity.KycDocument;
import com.fixkaro.entity.Notification;
import com.fixkaro.entity.User;
import com.fixkaro.exception.BadRequestException;
import com.fixkaro.exception.ResourceNotFoundException;
import com.fixkaro.repository.BookingRepository;
import com.fixkaro.repository.KycDocumentRepository;
import com.fixkaro.repository.NotificationRepository;
import com.fixkaro.repository.UserRepository;
import com.fixkaro.util.SecurityUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class UserService {

    private static final List<String> ALLOWED_IMAGE_TYPES = Arrays.asList(
            "image/jpeg", "image/png", "image/gif", "image/webp");
    private static final List<String> ALLOWED_DOC_TYPES = Arrays.asList(
            "image/jpeg", "image/png", "application/pdf");
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024L;

    private final UserRepository userRepository;
    private final KycDocumentRepository kycDocumentRepository;
    private final NotificationRepository notificationRepository;
    private final BookingRepository bookingRepository;
    private final SecurityUtils securityUtils;

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    public UserService(UserRepository userRepository, KycDocumentRepository kycDocumentRepository,
                       NotificationRepository notificationRepository, BookingRepository bookingRepository,
                       SecurityUtils securityUtils) {
        this.userRepository = userRepository;
        this.kycDocumentRepository = kycDocumentRepository;
        this.notificationRepository = notificationRepository;
        this.bookingRepository = bookingRepository;
        this.securityUtils = securityUtils;
    }

    public UserResponse getProfile() {
        return UserResponse.from(securityUtils.getCurrentUser());
    }

    @Transactional
    public UserResponse updateProfile(UpdateProfileRequest req) {
        User user = securityUtils.getCurrentUser();
        if (req.getName() != null && !req.getName().isBlank()) user.setName(req.getName());
        if (req.getPhone() != null) user.setPhone(req.getPhone());
        if (req.getAddress() != null) user.setAddress(req.getAddress());
        userRepository.save(user);
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateSkills(UpdateSkillsRequest req) {
        User user = securityUtils.getCurrentUser();
        if (user.getRole() != User.Role.PROVIDER) {
            throw new BadRequestException("Only providers can update skills");
        }
        user.setSkills(String.join(",", req.getSkills()));
        userRepository.save(user);
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse updateAvailability(AvailabilityRequest req) {
        User user = securityUtils.getCurrentUser();
        if (user.getRole() != User.Role.PROVIDER) {
            throw new BadRequestException("Only providers can update availability");
        }
        user.setAvailable(req.getAvailable());
        userRepository.save(user);
        return UserResponse.from(user);
    }

    @Transactional
    public List<KycDocumentResponse> uploadKyc(KycUploadRequest req) {
        User provider = securityUtils.getCurrentUser();
        if (provider.getRole() != User.Role.PROVIDER) {
            throw new BadRequestException("Only providers can upload KYC");
        }

        return req.getDocuments().stream().map(docReq -> {
            KycDocument doc = new KycDocument();
            doc.setProvider(provider);
            try {
                doc.setDocumentType(KycDocument.DocumentType.valueOf(docReq.getType().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid document type: " + docReq.getType());
            }
            doc.setDocumentUrl(docReq.getUrl());
            doc.setVerificationStatus(KycDocument.VerificationStatus.PENDING);
            kycDocumentRepository.save(doc);
            return KycDocumentResponse.from(doc);
        }).collect(Collectors.toList());
    }

    public List<KycDocumentResponse> getMyKyc() {
        User provider = securityUtils.getCurrentUser();
        return kycDocumentRepository.findByProvider(provider)
                .stream().map(KycDocumentResponse::from).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, String> uploadProfilePicture(MultipartFile file) throws IOException {
        User user = securityUtils.getCurrentUser();
        validateFile(file, ALLOWED_IMAGE_TYPES);

        String filename = UUID.randomUUID() + "_" + sanitizeFilename(file.getOriginalFilename());
        Path uploadPath = Paths.get(uploadDir, "profiles");
        Files.createDirectories(uploadPath);
        Files.copy(file.getInputStream(), uploadPath.resolve(filename));

        user.setProfilePicture("/uploads/profiles/" + filename);
        userRepository.save(user);

        return Map.of("profilePicture", user.getProfilePicture(), "message", "Profile picture updated");
    }

    @Transactional
    public Map<String, String> uploadKycFile(MultipartFile file, String documentType) throws IOException {
        User provider = securityUtils.getCurrentUser();
        if (provider.getRole() != User.Role.PROVIDER) {
            throw new BadRequestException("Only providers can upload KYC documents");
        }
        validateFile(file, ALLOWED_DOC_TYPES);

        String filename = UUID.randomUUID() + "_" + sanitizeFilename(file.getOriginalFilename());
        Path uploadPath = Paths.get(uploadDir, "kyc");
        Files.createDirectories(uploadPath);
        Files.copy(file.getInputStream(), uploadPath.resolve(filename));

        String fileUrl = "/uploads/kyc/" + filename;

        KycDocument doc = new KycDocument();
        doc.setProvider(provider);
        try {
            doc.setDocumentType(KycDocument.DocumentType.valueOf(documentType.toUpperCase()));
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid document type: " + documentType);
        }
        doc.setDocumentUrl(fileUrl);
        doc.setVerificationStatus(KycDocument.VerificationStatus.PENDING);
        kycDocumentRepository.save(doc);

        return Map.of("documentUrl", fileUrl, "message", "KYC document uploaded");
    }

    public Map<String, Object> getProviderDashboard() {
        User provider = securityUtils.getCurrentUser();
        var jobs = bookingRepository.findByProviderOrderByCreatedAtDesc(provider);
        double totalEarnings = jobs.stream()
                .filter(b -> b.getStatus() == Booking.Status.COMPLETED)
                .mapToDouble(b -> b.getTotalPrice().doubleValue())
                .sum();

        return Map.of(
                "provider", UserResponse.from(provider),
                "totalJobs", jobs.size(),
                "completedJobs", provider.getCompletedJobs() != null ? provider.getCompletedJobs() : 0,
                "totalEarnings", totalEarnings,
                "averageRating", provider.getAverageRating() != null ? provider.getAverageRating() : 0.0,
                "recentJobs", jobs.stream().limit(5).map(BookingResponse::from).collect(Collectors.toList())
        );
    }

    public Map<String, Object> getCustomerDashboard() {
        User customer = securityUtils.getCurrentUser();
        var bookings = bookingRepository.findByCustomerOrderByCreatedAtDesc(customer);
        long emergencyUsed = bookings.stream().filter(Booking::isEmergency).count();

        return Map.of(
                "customer", UserResponse.from(customer),
                "totalBookings", bookings.size(),
                "completedBookings", bookings.stream().filter(b -> b.getStatus() == Booking.Status.COMPLETED).count(),
                "pendingBookings", bookings.stream().filter(b ->
                        b.getStatus() == Booking.Status.PENDING || b.getStatus() == Booking.Status.ASSIGNED).count(),
                "emergencyUsed", emergencyUsed,
                "recentBookings", bookings.stream().limit(5).map(BookingResponse::from).collect(Collectors.toList())
        );
    }

    public List<Map<String, Object>> getNotifications() {
        User user = securityUtils.getCurrentUser();
        return notificationRepository.findByUserOrderByCreatedAtDesc(user)
                .stream().map(n -> Map.<String, Object>of(
                        "id", n.getId(),
                        "title", n.getTitle(),
                        "message", n.getMessage(),
                        "type", n.getNotificationType(),
                        "isRead", n.isRead(),
                        "createdAt", n.getCreatedAt()
                )).collect(Collectors.toList());
    }

    @Transactional
    public void markNotificationRead(Long notificationId) {
        User user = securityUtils.getCurrentUser();
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(user.getId())) {
            throw new BadRequestException("Access denied");
        }
        n.setRead(true);
        notificationRepository.save(n);
    }

    private void validateFile(MultipartFile file, List<String> allowedTypes) {
        if (file.isEmpty()) throw new BadRequestException("File is empty");
        if (file.getSize() > MAX_FILE_SIZE) throw new BadRequestException("File too large (max 10MB)");
        String contentType = file.getContentType();
        if (contentType == null || !allowedTypes.contains(contentType)) {
            throw new BadRequestException("Invalid file type");
        }
    }

    private String sanitizeFilename(String filename) {
        if (filename == null) return "file";
        return filename.replaceAll("[^a-zA-Z0-9._-]", "_");
    }
}
