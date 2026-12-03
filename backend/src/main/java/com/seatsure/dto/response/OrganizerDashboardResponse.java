package com.seatsure.dto.response;

import java.util.List;

public record OrganizerDashboardResponse(
        long totalEvents,
        long totalCapacity,
        long availableSeats,
        long activeHoldsSeats,
        long confirmedBookingsSeats,
        long cancelledBookingsSeats,
        double occupancyPercentage,
        List<EventPerformanceItem> eventPerformance,
        List<BookingResponse> recentBookings,
        List<EventResponse> events
) {
    public record EventPerformanceItem(
            Long eventId,
            String eventName,
            int capacity,
            int availableSeats,
            int activeHoldsSeats,
            int confirmedBookingsSeats,
            double occupancyPercentage
    ) {}
}
