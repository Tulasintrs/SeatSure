package com.seatsure.dto.request;

import jakarta.validation.constraints.Size;

public record CancelBookingRequest(
        @Size(max = 255, message = "Reason must not exceed 255 characters")
        String reason
) {}
