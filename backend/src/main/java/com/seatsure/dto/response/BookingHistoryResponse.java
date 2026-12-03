package com.seatsure.dto.response;

import java.time.Instant;

public record BookingHistoryResponse(
        Long id,
        Long eventId,
        String eventName,
        Long holdId,
        Long bookingId,
        String action,
        Integer seatsCount,
        String details,
        Instant createdAt
) {}
