package com.seatsure.dto.response;

import com.seatsure.entity.BookingStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record BookingResponse(
        Long id,
        String bookingReference,
        Long holdId,
        String holdReference,
        Long eventId,
        String eventName,
        String eventVenue,
        String eventLocation,
        String eventBannerUrl,
        LocalDate eventDate,
        LocalTime eventTime,
        String cancellationPolicy,
        boolean cancellableNow,
        Long userId,
        String userFullName,
        String userEmail,
        Integer seatsCount,
        BookingStatus status,
        String idempotencyKey,
        Instant bookedAt,
        Instant cancelledAt,
        String cancellationReason
) {}
