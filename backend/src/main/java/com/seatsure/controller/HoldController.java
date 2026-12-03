package com.seatsure.controller;

import com.seatsure.dto.request.CreateHoldRequest;
import com.seatsure.dto.response.HoldResponse;
import com.seatsure.security.SecurityUtils;
import com.seatsure.service.HoldService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class HoldController {

    private final HoldService holdService;

    public HoldController(HoldService holdService) {
        this.holdService = holdService;
    }

    @PostMapping("/events/{eventId}/holds")
    public ResponseEntity<HoldResponse> createHold(@PathVariable Long eventId,
                                                   @Valid @RequestBody CreateHoldRequest request,
                                                   HttpServletRequest httpRequest) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(holdService.createHold(userId, eventId, request, httpRequest));
    }

    @GetMapping("/holds/my")
    public ResponseEntity<List<HoldResponse>> getMyHolds() {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(holdService.getMyHolds(userId));
    }

    @GetMapping("/holds/{holdId}")
    public ResponseEntity<HoldResponse> getHold(@PathVariable Long holdId) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(holdService.getHoldById(userId, holdId));
    }

    @DeleteMapping("/holds/{holdId}")
    public ResponseEntity<HoldResponse> cancelHold(@PathVariable Long holdId, HttpServletRequest httpRequest) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(holdService.cancelHold(userId, holdId, httpRequest));
    }
}
