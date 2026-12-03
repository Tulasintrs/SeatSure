package com.seatsure.service;

import com.seatsure.dto.request.ChangePasswordRequest;
import com.seatsure.dto.request.UpdateProfileRequest;
import com.seatsure.dto.response.MessageResponse;
import com.seatsure.dto.response.UserResponse;
import com.seatsure.entity.User;
import com.seatsure.exception.BadRequestException;
import com.seatsure.exception.ResourceNotFoundException;
import com.seatsure.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Map;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AnalyticsService analyticsService;
    private final TransactionTemplate txTemplate;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AnalyticsService analyticsService,
                       PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.analyticsService = analyticsService;
        this.txTemplate = new TransactionTemplate(transactionManager);
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(Long userId) {
        User user = findUser(userId);
        return toUserResponse(user);
    }

    public UserResponse updateProfile(Long userId, UpdateProfileRequest request, HttpServletRequest httpRequest) {
        UserResponse response = txTemplate.execute(status -> {
            User user = findUser(userId);
            user.setFullName(request.fullName().trim());
            user.setPhone(request.phone() != null && !request.phone().isBlank() ? request.phone().trim() : null);
            User updated = userRepository.save(user);
            return toUserResponse(updated);
        });

        analyticsService.track(
                "PROFILE_UPDATED",
                response.id(),
                response.role().name(),
                Map.of("hasPhone", response.phone() != null),
                httpRequest
        );

        return response;
    }

    public MessageResponse changePassword(Long userId, ChangePasswordRequest request, HttpServletRequest httpRequest) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BadRequestException("PASSWORD_MISMATCH", "New passwords do not match.");
        }

        UserResponse updatedUser = txTemplate.execute(status -> {
            User user = findUser(userId);
            if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
                throw new BadRequestException("INVALID_PASSWORD", "Current password is incorrect.");
            }

            if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
                throw new BadRequestException("SAME_PASSWORD", "New password must be different from your current password.");
            }

            user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
            userRepository.save(user);
            return toUserResponse(user);
        });

        analyticsService.track(
                "PASSWORD_UPDATED",
                updatedUser.id(),
                updatedUser.role().name(),
                Map.of(),
                httpRequest
        );

        return new MessageResponse("Password updated successfully.");
    }

    public User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
    }

    public static UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getCreatedAt()
        );
    }
}
