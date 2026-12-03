package com.seatsure.controller;

import com.seatsure.dto.request.EventRequest;
import com.seatsure.dto.response.EventAvailabilityResponse;
import com.seatsure.dto.response.EventResponse;
import com.seatsure.dto.response.MessageResponse;
import com.seatsure.dto.response.PagedResponse;
import com.seatsure.entity.EventCategory;
import com.seatsure.security.SecurityUtils;
import com.seatsure.service.EventService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @PostMapping
    public ResponseEntity<EventResponse> createEvent(@Valid @RequestBody EventRequest request) {
        Long organizerId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.createEvent(organizerId, request));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<EventResponse>> searchEvents(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) EventCategory category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String venue,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size
    ) {
        return ResponseEntity.ok(eventService.searchEvents(query, category, date, venue, sort, page, size));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EventResponse> getEvent(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.getEventDetails(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<EventResponse> updateEvent(@PathVariable Long id,
                                                     @Valid @RequestBody EventRequest request) {
        Long organizerId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(eventService.updateEvent(organizerId, id, request));
    }

    @PostMapping("/{id}/close")
    public ResponseEntity<EventResponse> closeEvent(@PathVariable Long id) {
        Long organizerId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(eventService.closeEventBookings(organizerId, id));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<EventResponse> cancelEvent(@PathVariable Long id) {
        Long organizerId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(eventService.cancelEvent(organizerId, id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponse> deleteEvent(@PathVariable Long id) {
        Long organizerId = SecurityUtils.getCurrentUser().getId();
        eventService.deleteEvent(organizerId, id);
        return ResponseEntity.ok(new MessageResponse("Event deleted successfully."));
    }

    @GetMapping("/{id}/availability")
    public ResponseEntity<EventAvailabilityResponse> getAvailability(@PathVariable Long id) {
        return ResponseEntity.ok(eventService.getEventAvailability(id));
    }
}
