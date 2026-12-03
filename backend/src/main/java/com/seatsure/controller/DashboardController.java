package com.seatsure.controller;

import com.seatsure.dto.response.OrganizerDashboardResponse;
import com.seatsure.dto.response.UserDashboardResponse;
import com.seatsure.security.SecurityUtils;
import com.seatsure.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard/user")
    public ResponseEntity<UserDashboardResponse> getUserDashboard() {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(dashboardService.getUserDashboard(userId));
    }

    @GetMapping("/organizer/dashboard")
    public ResponseEntity<OrganizerDashboardResponse> getOrganizerDashboard() {
        Long organizerId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(dashboardService.getOrganizerDashboard(organizerId));
    }
}
