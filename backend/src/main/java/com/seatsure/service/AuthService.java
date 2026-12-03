package com.seatsure.service;

import com.seatsure.dto.request.ForgotPasswordRequest;
import com.seatsure.dto.request.LoginRequest;
import com.seatsure.dto.request.RegisterRequest;
import com.seatsure.dto.request.ResetPasswordRequest;
import com.seatsure.dto.response.AuthResponse;
import com.seatsure.dto.response.ForgotPasswordResponse;
import com.seatsure.dto.response.MessageResponse;
import com.seatsure.dto.response.UserResponse;
import com.seatsure.entity.PasswordResetToken;
import com.seatsure.entity.User;
import com.seatsure.exception.BadRequestException;
import com.seatsure.exception.ConflictException;
import com.seatsure.repository.PasswordResetTokenRepository;
import com.seatsure.repository.UserRepository;
import com.seatsure.security.JwtTokenProvider;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final AnalyticsService analyticsService;
    private final TransactionTemplate txTemplate;

    public AuthService(UserRepository userRepository,
                       PasswordResetTokenRepository resetTokenRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider jwtTokenProvider,
                       AnalyticsService analyticsService,
                       PlatformTransactionManager transactionManager) {
        this.userRepository = userRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
        this.analyticsService = analyticsService;
        this.txTemplate = new TransactionTemplate(transactionManager);
    }

    public UserResponse register(RegisterRequest request, HttpServletRequest httpRequest) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("PASSWORD_MISMATCH", "Passwords do not match.");
        }

        UserResponse savedResponse = txTemplate.execute(status -> {
            String normalizedEmail = request.email().trim().toLowerCase();
            if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
                throw new ConflictException("EMAIL_EXISTS", "An account with this email address already exists.");
            }

            User user = new User();
            user.setFullName(request.fullName().trim());
            user.setEmail(normalizedEmail);
            user.setPhone(request.phone() != null && !request.phone().isBlank() ? request.phone().trim() : null);
            user.setPasswordHash(passwordEncoder.encode(request.password()));
            user.setRole(request.role());

            User saved = userRepository.save(user);
            return UserService.toUserResponse(saved);
        });

        analyticsService.track(
                "ACCOUNT_CREATED",
                savedResponse.id(),
                savedResponse.role().name(),
                Map.of("role", savedResponse.role().name()),
                httpRequest
        );

        return savedResponse;
    }

    public AuthResponse login(LoginRequest request, HttpServletRequest httpRequest) {
        String normalizedEmail = request.email().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BadRequestException("User not found."));

        String token = jwtTokenProvider.generateToken(user.getId(), user.getEmail(), user.getRole(), request.rememberMe());
        long expiresInMs = jwtTokenProvider.getExpirationDurationMs(request.rememberMe());

        analyticsService.track(
                "USER_SIGNED_IN",
                user.getId(),
                user.getRole().name(),
                Map.of("rememberMe", request.rememberMe()),
                httpRequest
        );

        return new AuthResponse(token, "Bearer", expiresInMs, UserService.toUserResponse(user));
    }

    @Transactional
    public ForgotPasswordResponse forgotPassword(ForgotPasswordRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        userRepository.findByEmailIgnoreCase(normalizedEmail).ifPresent(user -> {
            PasswordResetToken resetToken = new PasswordResetToken();
            resetToken.setUser(user);
            resetToken.setToken(UUID.randomUUID().toString());
            resetToken.setExpiresAt(Instant.now().plus(30, ChronoUnit.MINUTES));
            resetToken.setUsed(false);
            resetTokenRepository.save(resetToken);

            log.info("Password reset token generated for user {} (expires in 30m): {}", user.getEmail(), resetToken.getToken());
        });

        return new ForgotPasswordResponse(
                "If an account exists for that email, a password reset token was generated. Note: No SMTP email service is currently configured on this server.",
                false
        );
    }

    public MessageResponse resetPassword(ResetPasswordRequest request, HttpServletRequest httpRequest) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BadRequestException("PASSWORD_MISMATCH", "Passwords do not match.");
        }

        UserResponse updatedUser = txTemplate.execute(status -> {
            PasswordResetToken resetToken = resetTokenRepository.findByToken(request.token().trim())
                    .orElseThrow(() -> new BadRequestException("INVALID_TOKEN", "Invalid or unknown password reset token."));

            if (Boolean.TRUE.equals(resetToken.getUsed()) || resetToken.getExpiresAt().isBefore(Instant.now())) {
                throw new BadRequestException("EXPIRED_TOKEN", "This password reset token has expired or already been used.");
            }

            User user = resetToken.getUser();
            user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
            userRepository.save(user);

            resetToken.setUsed(true);
            resetTokenRepository.save(resetToken);

            return UserService.toUserResponse(user);
        });

        analyticsService.track("PASSWORD_RESET", updatedUser.id(), updatedUser.role().name(), Map.of(), httpRequest);

        return new MessageResponse("Your password has been reset successfully. You may now sign in.");
    }
}
