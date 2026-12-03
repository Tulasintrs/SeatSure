package com.seatsure.dto.response;

import com.seatsure.entity.EventCategory;
import com.seatsure.entity.EventStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record EventResponse(
        Long id,
        Long organizerId,
        String organizerName,
        String name,
        String description,
        EventCategory category,
        String venue,
        String location,
        LocalDate eventDate,
        LocalTime eventTime,
        Integer totalCapacity,
        Integer availableSeats,
        Integer activeHoldsSeats,
        Integer confirmedBookingsSeats,
        String bannerUrl,
        Instant bookingOpenAt,
        Instant bookingCloseAt,
        String cancellationPolicy,
        Boolean cancellationAllowed,
        Integer cancellationCutoffHours,
        EventStatus status,
        Instant createdAt
) {}
