package com.seatsure.dto.request;

import com.seatsure.entity.EventCategory;
import com.seatsure.entity.EventStatus;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record EventRequest(
        @NotBlank(message = "Event name is required")
        @Size(min = 3, max = 180, message = "Event name must be between 3 and 180 characters")
        String name,

        @NotBlank(message = "Description is required")
        @Size(min = 10, max = 5000, message = "Description must be between 10 and 5000 characters")
        String description,

        @NotNull(message = "Event category is required")
        EventCategory category,

        @NotBlank(message = "Venue is required")
        @Size(max = 200, message = "Venue must not exceed 200 characters")
        String venue,

        @Size(max = 255, message = "Location must not exceed 255 characters")
        String location,

        @NotNull(message = "Event date is required")
        LocalDate eventDate,

        @NotNull(message = "Event time is required")
        LocalTime eventTime,

        @NotNull(message = "Total seat capacity is required")
        @Min(value = 1, message = "Capacity must be at least 1 seat")
        @Max(value = 100000, message = "Capacity cannot exceed 100,000 seats")
        Integer totalCapacity,

        @Size(max = 500, message = "Banner URL must not exceed 500 characters")
        String bannerUrl,

        @NotNull(message = "Booking opening date/time is required")
        Instant bookingOpenAt,

        @NotNull(message = "Booking closing date/time is required")
        Instant bookingCloseAt,

        @NotBlank(message = "Cancellation policy is required")
        @Size(max = 2000, message = "Cancellation policy must not exceed 2000 characters")
        String cancellationPolicy,

        Boolean cancellationAllowed,

        @Min(value = 0, message = "Cutoff hours cannot be negative")
        @Max(value = 720, message = "Cutoff hours cannot exceed 720")
        Integer cancellationCutoffHours,

        EventStatus status
) {}
