package com.seatsure.dto.response;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record AnalyticsSummaryResponse(
        Map<String, Long> eventCounts,
        List<RecentAnalyticsItem> recentEvents
) {
    public record RecentAnalyticsItem(
            Long id,
            String eventType,
            Long userId,
            String userRole,
            String metadataJson,
            Instant createdAt
    ) {}
}
