package com.seatsure.dto.response;

public record ForgotPasswordResponse(
        String message,
        boolean emailServiceConfigured
) {}
