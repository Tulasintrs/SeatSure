package com.seatsure.dto.response;

import java.util.List;

public record AiRecommendationResponse(
        boolean aiPowered,
        boolean gatewayConfigured,
        String model,
        String summary,
        List<RecommendedEventItem> recommendations
) {
    public record RecommendedEventItem(
            EventResponse event,
            int matchScore,
            String reason
    ) {}
}
