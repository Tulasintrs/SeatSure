package com.seatsure.controller;

import com.seatsure.dto.request.AiRecommendationRequest;
import com.seatsure.dto.response.AiRecommendationResponse;
import com.seatsure.service.AiRecommendationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/recommendations")
public class RecommendationController {

    private final AiRecommendationService aiRecommendationService;

    public RecommendationController(AiRecommendationService aiRecommendationService) {
        this.aiRecommendationService = aiRecommendationService;
    }

    @PostMapping
    public ResponseEntity<AiRecommendationResponse> recommend(@Valid @RequestBody AiRecommendationRequest request) {
        return ResponseEntity.ok(aiRecommendationService.recommendEvents(request));
    }
}
