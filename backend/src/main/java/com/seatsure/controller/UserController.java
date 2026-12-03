package com.seatsure.controller;

import com.seatsure.dto.request.ChangePasswordRequest;
import com.seatsure.dto.request.UpdateProfileRequest;
import com.seatsure.dto.response.MessageResponse;
import com.seatsure.dto.response.UserResponse;
import com.seatsure.security.SecurityUtils;
import com.seatsure.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getProfile() {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(userService.getProfile(userId));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest request,
                                                      HttpServletRequest httpRequest) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(userService.updateProfile(userId, request, httpRequest));
    }

    @PutMapping("/me/password")
    public ResponseEntity<MessageResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request,
                                                          HttpServletRequest httpRequest) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(userService.changePassword(userId, request, httpRequest));
    }
}
