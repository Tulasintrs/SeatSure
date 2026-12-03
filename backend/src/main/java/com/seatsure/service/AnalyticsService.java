package com.seatsure.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.response.AnalyticsSummaryResponse;
import com.seatsure.entity.AnalyticsEvent;
import com.seatsure.repository.AnalyticsEventRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AnalyticsService {

    private static final Logger log = LoggerFactory.getLogger(AnalyticsService.class);

    private final AnalyticsEventRepository analyticsEventRepository;
    private final ObjectMapper objectMapper;

    public AnalyticsService(AnalyticsEventRepository analyticsEventRepository, ObjectMapper objectMapper) {
        this.analyticsEventRepository = analyticsEventRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void track(String eventType, Long userId, String userRole, Map<String, Object> metadata, HttpServletRequest request) {
        try {
            AnalyticsEvent event = new AnalyticsEvent();
            event.setEventType(eventType);
            event.setUserId(userId);
            event.setUserRole(userRole);
            event.setMetadataJson(serializeMetadata(metadata));
            if (request != null) {
                event.setIpAddress(extractClientIp(request));
                String ua = request.getHeader("User-Agent");
                event.setUserAgent(ua != null && ua.length() > 250 ? ua.substring(0, 250) : ua);
            }
            analyticsEventRepository.save(event);
        } catch (Exception ex) {
            log.warn("Failed to persist analytics event {}: {}", eventType, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public AnalyticsSummaryResponse getSummary() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (Object[] row : analyticsEventRepository.countGroupedByEventType()) {
            counts.put((String) row[0], ((Number) row[1]).longValue());
        }
        List<AnalyticsSummaryResponse.RecentAnalyticsItem> recent = analyticsEventRepository
                .findTop50ByOrderByCreatedAtDesc()
                .stream()
                .map(e -> new AnalyticsSummaryResponse.RecentAnalyticsItem(
                        e.getId(),
                        e.getEventType(),
                        e.getUserId(),
                        e.getUserRole(),
                        e.getMetadataJson(),
                        e.getCreatedAt()
                ))
                .toList();
        return new AnalyticsSummaryResponse(counts, recent);
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.RecentAnalyticsItem> getUserEvents(Long userId) {
        return analyticsEventRepository.findTop20ByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(e -> new AnalyticsSummaryResponse.RecentAnalyticsItem(
                        e.getId(),
                        e.getEventType(),
                        e.getUserId(),
                        e.getUserRole(),
                        e.getMetadataJson(),
                        e.getCreatedAt()
                ))
                .toList();
    }

    private String serializeMetadata(Map<String, Object> metadata) {
        if (metadata == null || metadata.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(metadata);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
