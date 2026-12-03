package com.seatsure.dto.response;

import java.util.List;

public record UserDashboardResponse(
        long totalBookings,
        long activeHolds,
        long upcomingEventsCount,
        long cancelledBookings,
        List<BookingResponse> upcomingBookings,
        List<HoldResponse> activeHoldList,
        List<BookingHistoryResponse> recentActivity,
        List<EventResponse> recommendedEvents
) {}
