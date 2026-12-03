package com.seatsure.controller;

import com.seatsure.dto.request.CancelBookingRequest;
import com.seatsure.dto.response.BookingResponse;
import com.seatsure.security.SecurityUtils;
import com.seatsure.service.BookingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/holds/{holdId}/confirm")
    public ResponseEntity<BookingResponse> confirmHold(
            @PathVariable Long holdId,
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            HttpServletRequest httpRequest
    ) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(bookingService.confirmHold(userId, holdId, idempotencyKey, httpRequest));
    }

    @GetMapping("/bookings/my")
    public ResponseEntity<List<BookingResponse>> getMyBookings() {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(bookingService.getMyBookings(userId));
    }

    @GetMapping("/bookings/{bookingId}")
    public ResponseEntity<BookingResponse> getBooking(@PathVariable Long bookingId) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(bookingService.getBookingById(userId, bookingId));
    }

    @DeleteMapping("/bookings/{bookingId}")
    public ResponseEntity<BookingResponse> cancelBooking(
            @PathVariable Long bookingId,
            @Valid @RequestBody(required = false) CancelBookingRequest request,
            HttpServletRequest httpRequest
    ) {
        Long userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(bookingService.cancelBooking(userId, bookingId, request, httpRequest));
    }
}
