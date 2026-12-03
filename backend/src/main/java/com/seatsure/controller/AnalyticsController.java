package com.seatsure.controller;

import com.seatsure.dto.request.AnalyticsTrackRequest;
import com.seatsure.dto.response.AnalyticsSummaryResponse;
import com.seatsure.dto.response.MessageResponse;
import com.seatsure.security.SecurityUtils;
import com.seatsure.security.UserPrincipal;
import com.seatsure.service.AnalyticsService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @PostMapping("/track")
    public ResponseEntity<MessageResponse> track(@Valid @RequestBody AnalyticsTrackRequest request,
                                                 HttpServletRequest httpRequest) {
        UserPrincipal current = SecurityUtils.getCurrentUserOrNull();
        Long userId = current != null ? current.getId() : null;
        String role = current != null ? current.getRole().name() : "GUEST";
        analyticsService.track(request.eventType(), userId, role, request.metadata(), httpRequest);
        return ResponseEntity.ok(new MessageResponse("Event recorded."));
    }

    @GetMapping("/summary")
    public ResponseEntity<AnalyticsSummaryResponse> summary() {
        return ResponseEntity.ok(analyticsService.getSummary());
    }

    @GetMapping("/me")
    public ResponseEntity<List<AnalyticsSummaryResponse.RecentAnalyticsItem>> myAnalytics() {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(analyticsService.getUserEvents(userId));
    }
}
