package com.fixkaro.service;

import com.fixkaro.dto.request.AuthRequests.*;
import com.fixkaro.dto.response.ApiResponses.*;
import com.fixkaro.entity.User;
import com.fixkaro.exception.BadRequestException;
import com.fixkaro.exception.ResourceNotFoundException;
import com.fixkaro.exception.UnauthorizedException;
import com.fixkaro.repository.UserRepository;
import com.fixkaro.security.CustomUserDetailsService;
import com.fixkaro.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, AuthenticationManager authenticationManager,
                       CustomUserDetailsService userDetailsService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmail(req.getEmail())) {
            throw new BadRequestException("Email already registered");
        }

        User.Role role;
        try {
            role = User.Role.valueOf(req.getRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid role: " + req.getRole());
        }

        if (role == User.Role.ADMIN) {
            throw new BadRequestException("Admin accounts cannot be self-registered");
        }

        User user = new User();
        user.setName(req.getName());
        user.setEmail(req.getEmail());
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user.setPhone(req.getPhone());
        user.setAddress(req.getAddress());
        user.setRole(role);

        if (role == User.Role.PROVIDER) {
            user.setProviderStatus(User.ProviderStatus.NEW);
            user.setAvailable(true);
            user.setAverageRating(0.0);
            user.setCompletedJobs(0);
            user.setEmergencyEligible(false);
        }

        String otp = generateOtp();
        user.setOtpCode(otp);
        user.setOtpExpiresAt(LocalDateTime.now().plusMinutes(10));
        user.setOtpAttempts(0);
        userRepository.save(user);

        log.info("DEV MODE - Registration OTP for {}: {}", req.getEmail(), otp);

        AuthResponse response = new AuthResponse();
        response.setRequiresOTP(true);
        response.setUserId(String.valueOf(user.getId()));
        response.setOtp(otp);
        return response;
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));

        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new UnauthorizedException("Invalid credentials"));

        if (!user.isActive()) {
            throw new UnauthorizedException("Account is suspended");
        }

        if (!user.isVerified()) {
            String otp = generateOtp();
            user.setOtpCode(otp);
            user.setOtpExpiresAt(LocalDateTime.now().plusMinutes(10));
            user.setOtpAttempts(0);
            userRepository.save(user);

            log.info("DEV MODE - Login OTP for {}: {}", req.getEmail(), otp);

            AuthResponse response = new AuthResponse();
            response.setRequiresOTP(true);
            response.setUserId(String.valueOf(user.getId()));
            response.setOtp(otp);
            return response;
        }

        return buildTokenResponse(user);
    }

    @Transactional
    public AuthResponse verifyOtp(VerifyOtpRequest req) {
        Long userId = parseLong(req.getUserId());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getOtpAttempts() >= 5) {
            throw new BadRequestException("Too many OTP attempts");
        }
        if (user.getOtpExpiresAt() == null || LocalDateTime.now().isAfter(user.getOtpExpiresAt())) {
            throw new BadRequestException("OTP has expired");
        }
        if (!req.getOtp().equals(user.getOtpCode())) {
            user.setOtpAttempts(user.getOtpAttempts() + 1);
            userRepository.save(user);
            throw new BadRequestException("Invalid OTP");
        }

        user.setVerified(true);
        user.setOtpCode(null);
        user.setOtpExpiresAt(null);
        user.setOtpAttempts(0);
        userRepository.save(user);

        return buildTokenResponse(user);
    }

    @Transactional
    public AuthResponse forgotPassword(ForgotPasswordRequest req) {
        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("No account found with that email"));

        String otp = generateOtp();
        user.setOtpCode(otp);
        user.setOtpExpiresAt(LocalDateTime.now().plusMinutes(15));
        user.setOtpAttempts(0);
        userRepository.save(user);

        log.info("DEV MODE - Password reset OTP for {}: {}", req.getEmail(), otp);

        AuthResponse response = new AuthResponse();
        response.setUserId(String.valueOf(user.getId()));
        response.setOtp(otp);
        return response;
    }

    @Transactional
    public AuthResponse verifyResetOtp(VerifyResetOtpRequest req) {
        Long userId = parseLong(req.getUserId());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getOtpAttempts() >= 5) {
            throw new BadRequestException("Too many attempts");
        }
        if (user.getOtpExpiresAt() == null || LocalDateTime.now().isAfter(user.getOtpExpiresAt())) {
            throw new BadRequestException("OTP has expired");
        }
        if (!req.getOtp().equals(user.getOtpCode())) {
            user.setOtpAttempts(user.getOtpAttempts() + 1);
            userRepository.save(user);
            throw new BadRequestException("Invalid OTP");
        }

        String resetToken = UUID.randomUUID().toString();
        user.setResetToken(resetToken);
        user.setResetTokenExpiresAt(LocalDateTime.now().plusMinutes(30));
        user.setOtpCode(null);
        user.setOtpAttempts(0);
        userRepository.save(user);

        AuthResponse r = new AuthResponse();
        r.setUserId(String.valueOf(user.getId()));
        r.setOtp(resetToken); // reuse otp field to carry resetToken
        return r;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        User user = userRepository.findByResetToken(req.getResetToken())
                .orElseThrow(() -> new BadRequestException("Invalid or expired reset token"));

        if (user.getResetTokenExpiresAt() == null || LocalDateTime.now().isAfter(user.getResetTokenExpiresAt())) {
            throw new BadRequestException("Reset token has expired");
        }

        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiresAt(null);
        userRepository.save(user);
    }

    public UserResponse getMe(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return UserResponse.from(user);
    }

    private AuthResponse buildTokenResponse(User user) {
        UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        String token = jwtService.generateToken(userDetails);

        AuthResponse response = new AuthResponse();
        response.setToken(token);
        response.setUser(UserResponse.from(user));
        return response;
    }

    private String generateOtp() {
        return String.format("%06d", RANDOM.nextInt(1000000));
    }

    private Long parseLong(String s) {
        try { return Long.parseLong(s); }
        catch (NumberFormatException e) { throw new BadRequestException("Invalid user ID"); }
    }
}
