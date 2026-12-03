package com.seatsure.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record AnalyticsTrackRequest(
        @NotBlank(message = "Event type is required")
        @Size(max = 60)
        String eventType,

        Map<String, Object> metadata
) {}
