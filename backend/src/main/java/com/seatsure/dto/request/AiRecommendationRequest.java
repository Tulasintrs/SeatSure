package com.seatsure.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AiRecommendationRequest(
        @NotBlank(message = "Please describe your event interests or preferences")
        @Size(max = 500, message = "Interests description must not exceed 500 characters")
        String interests,

        List<String> preferredCategories,

        @Size(max = 120)
        String preferredLocation,

        @Min(1)
        @Max(20)
        Integer partySize
) {}
