package com.seatsure.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.request.AiRecommendationRequest;
import com.seatsure.dto.response.AiRecommendationResponse;
import com.seatsure.dto.response.EventResponse;
import com.seatsure.entity.Event;
import com.seatsure.entity.EventStatus;
import com.seatsure.repository.EventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AiRecommendationService {

    private static final Logger log = LoggerFactory.getLogger(AiRecommendationService.class);

    private final EventRepository eventRepository;
    private final EventService eventService;
    private final HoldExpirationService holdExpirationService;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String gatewayUrl;
    private final String apiKey;
    private final String model;

    public AiRecommendationService(EventRepository eventRepository,
                                   EventService eventService,
                                   HoldExpirationService holdExpirationService,
                                   RestClient restClient,
                                   ObjectMapper objectMapper,
                                   @Value("${app.ai-gateway.url:}") String gatewayUrl,
                                   @Value("${app.ai-gateway.api-key:}") String apiKey,
                                   @Value("${app.ai-gateway.model:openai/gpt-4o-mini}") String model) {
        this.eventRepository = eventRepository;
        this.eventService = eventService;
        this.holdExpirationService = holdExpirationService;
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.gatewayUrl = gatewayUrl;
        this.apiKey = apiKey;
        this.model = model;
    }

    @Transactional
    public AiRecommendationResponse recommendEvents(AiRecommendationRequest request) {
        holdExpirationService.expireAllDueHolds();

        int partySize = request.partySize() != null ? request.partySize() : 1;
        List<Event> candidates = eventRepository.findByStatusInOrderByEventDateAsc(List.of(EventStatus.OPEN, EventStatus.UPCOMING));
        List<EventResponse> availableEvents = candidates.stream()
                .map(eventService::buildEventResponse)
                .filter(e -> e.availableSeats() >= partySize)
                .toList();

        if (availableEvents.isEmpty()) {
            return new AiRecommendationResponse(
                    false,
                    isGatewayConfigured(),
                    model,
                    "No upcoming or open events currently have at least " + partySize + " seat(s) available.",
                    List.of()
            );
        }

        if (isGatewayConfigured()) {
            try {
                AiRecommendationResponse aiResponse = callAiGateway(request, availableEvents, partySize);
                if (aiResponse != null && !aiResponse.recommendations().isEmpty()) {
                    return aiResponse;
                }
            } catch (Exception ex) {
                log.warn("AI Gateway call failed, falling back to live catalog matching: {}", ex.getMessage());
            }
        }

        return buildDeterministicFallback(request, availableEvents, partySize);
    }

    private boolean isGatewayConfigured() {
        return gatewayUrl != null && !gatewayUrl.isBlank() && apiKey != null && !apiKey.isBlank();
    }

    private AiRecommendationResponse callAiGateway(AiRecommendationRequest request,
                                                     List<EventResponse> availableEvents,
                                                     int partySize) throws Exception {
        String catalogJson = availableEvents.stream()
                .map(e -> String.format(
                        "{\"id\":%d,\"name\":%s,\"category\":\"%s\",\"venue\":%s,\"location\":%s,\"date\":\"%s\",\"availableSeats\":%d,\"description\":%s}",
                        e.id(),
                        jsonString(e.name()),
                        e.category().name(),
                        jsonString(e.venue()),
                        jsonString(e.location() != null ? e.location() : ""),
                        e.eventDate(),
                        e.availableSeats(),
                        jsonString(truncate(e.description(), 220))
                ))
                .collect(Collectors.joining(",", "[", "]"));

        String userPrompt = String.format(
                "User interests: %s\nPreferred categories: %s\nPreferred location: %s\nParty size: %d\n\nAvailable Events Catalog:\n%s\n\nReturn strict JSON object with keys: summary (string) and recommendations (array of up to 4 objects with eventId (number), matchScore (integer 1-100), reason (concise 1-sentence explanation referencing only real catalog facts)).",
                request.interests(),
                request.preferredCategories() != null ? String.join(", ", request.preferredCategories()) : "Any",
                request.preferredLocation() != null ? request.preferredLocation() : "Any",
                partySize,
                catalogJson
        );

        Map<String, Object> body = Map.of(
                "model", model,
                "temperature", 0.3,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(
                        Map.of("role", "system", "content", "You are SeatSure's event recommendation assistant. Recommend only events present in the provided JSON catalog. Respond only with valid JSON."),
                        Map.of("role", "user", "content", userPrompt)
                )
        );

        String rawResponse = restClient.post()
                .uri(gatewayUrl)
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + apiKey)
                .body(body)
                .retrieve()
                .body(String.class);

        JsonNode root = objectMapper.readTree(rawResponse);
        String content = root.path("choices").path(0).path("message").path("content").asText();
        JsonNode parsed = objectMapper.readTree(content);

        Map<Long, EventResponse> byId = availableEvents.stream()
                .collect(Collectors.toMap(EventResponse::id, e -> e));

        List<AiRecommendationResponse.RecommendedEventItem> items = new ArrayList<>();
        for (JsonNode rec : parsed.path("recommendations")) {
            long eventId = rec.path("eventId").asLong(-1);
            EventResponse matched = byId.get(eventId);
            if (matched != null) {
                int score = Math.min(100, Math.max(1, rec.path("matchScore").asInt(80)));
                String reason = rec.path("reason").asText("Matches your stated event interests.");
                items.add(new AiRecommendationResponse.RecommendedEventItem(matched, score, reason));
            }
        }

        String summary = parsed.path("summary").asText("Personalized recommendations generated via AI Gateway.");
        return new AiRecommendationResponse(true, true, model, summary, items);
    }

    private AiRecommendationResponse buildDeterministicFallback(AiRecommendationRequest request,
                                                              List<EventResponse> availableEvents,
                                                              int partySize) {
        String[] tokens = request.interests().toLowerCase().split("[^a-z0-9]+");
        Set<String> preferredCats = request.preferredCategories() == null
                ? Set.of()
                : request.preferredCategories().stream().map(String::toUpperCase).collect(Collectors.toSet());
        String locPref = request.preferredLocation() != null ? request.preferredLocation().trim().toLowerCase() : "";

        List<AiRecommendationResponse.RecommendedEventItem> scored = new ArrayList<>();
        for (EventResponse e : availableEvents) {
            int score = 45;
            List<String> reasons = new ArrayList<>();
            String haystack = (e.name() + " " + e.description() + " " + e.category().name() + " " + e.venue() + " " + (e.location() != null ? e.location() : "")).toLowerCase();

            if (preferredCats.contains(e.category().name())) {
                score += 25;
                reasons.add("Matches your selected category (" + e.category().name().replace('_', ' ') + ")");
            }
            if (!locPref.isBlank() && haystack.contains(locPref)) {
                score += 15;
                reasons.add("Located near " + request.preferredLocation());
            }

            int keywordHits = 0;
            for (String token : tokens) {
                if (token.length() >= 3 && haystack.contains(token)) {
                    keywordHits++;
                }
            }
            if (keywordHits > 0) {
                score += Math.min(25, keywordHits * 10);
                reasons.add("Aligns with your interests (" + keywordHits + " keyword match" + (keywordHits > 1 ? "es" : "") + ")");
            }
            if (reasons.isEmpty()) {
                reasons.add("Available for " + partySize + " seat(s) on " + e.eventDate());
            }

            scored.add(new AiRecommendationResponse.RecommendedEventItem(
                    e,
                    Math.min(99, score),
                    String.join(" • ", reasons)
            ));
        }

        scored.sort(Comparator.comparingInt(AiRecommendationResponse.RecommendedEventItem::matchScore).reversed());
        List<AiRecommendationResponse.RecommendedEventItem> top = scored.stream().limit(4).toList();

        String summary = isGatewayConfigured()
                ? "AI Gateway request could not be completed right now; showing live catalog matches based on your preferences."
                : "AI Gateway API key is not configured on the backend (AI_GATEWAY_API_KEY). Showing transparent live catalog matches instead.";

        return new AiRecommendationResponse(false, isGatewayConfigured(), "catalog-matcher", summary, top);
    }

    private String jsonString(String input) {
        try {
            return objectMapper.writeValueAsString(input);
        } catch (Exception e) {
            return "\"\"";
        }
    }

    private String truncate(String text, int max) {
        if (text == null) return "";
        return text.length() <= max ? text : text.substring(0, max) + "...";
    }
}
