package com.seatsure.dto.response;

import com.seatsure.entity.EventStatus;
import java.time.Instant;

public record EventAvailabilityResponse(
        Long eventId,
        EventStatus status,
        Integer totalCapacity,
        Integer availableSeats,
        Integer activeHoldsSeats,
        Integer confirmedBookingsSeats,
        boolean bookable,
        String availabilityMessage,
        Instant checkedAt
) {}
