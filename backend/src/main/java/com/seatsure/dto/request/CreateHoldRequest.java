package com.seatsure.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateHoldRequest(
        @NotNull(message = "Seat quantity is required")
        @Min(value = 1, message = "You must hold at least 1 seat")
        @Max(value = 20, message = "You can hold at most 20 seats per request")
        Integer seatsCount
) {}
