package com.fixkaro.controller;

import com.fixkaro.dto.request.UserRequests.UpdateProfileRequest;
import com.fixkaro.dto.response.ApiResponses.UserResponse;
import com.fixkaro.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/profile-picture")
    public ResponseEntity<Map<String, String>> uploadProfilePicture(
            @RequestParam("profilePicture") MultipartFile file) throws IOException {
        return ResponseEntity.ok(userService.uploadProfilePicture(file));
    }

    @PostMapping("/kyc-file")
    public ResponseEntity<Map<String, String>> uploadKycFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam("documentType") String documentType) throws IOException {
        return ResponseEntity.ok(userService.uploadKycFile(file, documentType));
    }

    @PatchMapping("/profile")
    public ResponseEntity<UserResponse> updateProfile(@RequestBody UpdateProfileRequest req) {
        return ResponseEntity.ok(userService.updateProfile(req));
    }
}
