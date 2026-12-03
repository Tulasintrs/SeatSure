package com.seatsure.dto.response;

import com.seatsure.entity.HoldStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record HoldResponse(
        Long id,
        String holdReference,
        Long eventId,
        String eventName,
        String eventVenue,
        String eventBannerUrl,
        LocalDate eventDate,
        LocalTime eventTime,
        Long userId,
        Integer seatsCount,
        HoldStatus status,
        Instant createdAt,
        Instant expiresAt,
        long remainingSeconds,
        Instant serverTime
) {}
