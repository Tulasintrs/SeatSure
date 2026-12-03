package com.seatsure.service;

import com.seatsure.dto.request.CreateHoldRequest;
import com.seatsure.dto.response.HoldResponse;
import com.seatsure.entity.*;
import com.seatsure.exception.*;
import com.seatsure.repository.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class HoldService {

    private final SeatHoldRepository seatHoldRepository;
    private final EventRepository eventRepository;
    private final EventInventoryRepository eventInventoryRepository;
    private final UserRepository userRepository;
    private final BookingHistoryRepository bookingHistoryRepository;
    private final HoldExpirationService holdExpirationService;
    private final EventService eventService;
    private final AnalyticsService analyticsService;
    private final TransactionTemplate txTemplate;
    private final long holdDurationSeconds;

    public HoldService(SeatHoldRepository seatHoldRepository,
                       EventRepository eventRepository,
                       EventInventoryRepository eventInventoryRepository,
                       UserRepository userRepository,
                       BookingHistoryRepository bookingHistoryRepository,
                       HoldExpirationService holdExpirationService,
                       EventService eventService,
                       AnalyticsService analyticsService,
                       PlatformTransactionManager transactionManager,
                       @Value("${app.hold.duration-seconds:120}") long holdDurationSeconds) {
        this.seatHoldRepository = seatHoldRepository;
        this.eventRepository = eventRepository;
        this.eventInventoryRepository = eventInventoryRepository;
        this.userRepository = userRepository;
        this.bookingHistoryRepository = bookingHistoryRepository;
        this.holdExpirationService = holdExpirationService;
        this.eventService = eventService;
        this.analyticsService = analyticsService;
        this.txTemplate = new TransactionTemplate(transactionManager);
        this.holdDurationSeconds = holdDurationSeconds;
    }

    public HoldResponse createHold(Long userId, Long eventId, CreateHoldRequest request, HttpServletRequest httpRequest) {
        int requestedSeats = request.seatsCount() != null ? request.seatsCount() : 0;
        if (requestedSeats <= 0) {
            throw new BadRequestException("Seat quantity must be at least 1.");
        }

        // Release any expired holds for this event before attempting atomic reservation
        holdExpirationService.expireDueHoldsForEvent(eventId);

        HoldResponse response = txTemplate.execute(status -> {
            Instant now = Instant.now();

            Event event = eventRepository.findByIdWithOrganizer(eventId)
                    .orElseThrow(() -> new ResourceNotFoundException("Event not found."));
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User account not found."));

            if (requestedSeats > event.getTotalCapacity()) {
                throw new BadRequestException("Requested seats exceed total event capacity (" + event.getTotalCapacity() + ").");
            }

            if (event.getStatus() == EventStatus.CANCELLED) {
                throw new ConflictException("This event has been cancelled.");
            }
            if (event.getStatus() == EventStatus.CLOSED) {
                throw new ConflictException("Bookings for this event are closed.");
            }
            if (now.isBefore(event.getBookingOpenAt())) {
                throw new ConflictException("Bookings for this event have not opened yet.");
            }
            if (now.isAfter(event.getBookingCloseAt())) {
                throw new ConflictException("The booking window for this event has closed.");
            }

            // CRITICAL G1: Atomic conditional inventory decrement at database level
            int updatedRows = eventInventoryRepository.decrementAvailableSeats(eventId, requestedSeats, now);
            if (updatedRows == 0) {
                throw new InsufficientSeatsException(
                        "Insufficient seats available. Requested " + requestedSeats + " seat(s), but fewer seats remain."
                );
            }

            SeatHold hold = new SeatHold();
            hold.setHoldReference(generateHoldReference());
            hold.setEvent(event);
            hold.setUser(user);
            hold.setSeatsCount(requestedSeats);
            hold.setStatus(HoldStatus.ACTIVE);
            hold.setCreatedAt(now);
            hold.setExpiresAt(now.plusSeconds(holdDurationSeconds));

            SeatHold savedHold = seatHoldRepository.save(hold);

            // Refresh event status to FULL if zero seats remain
            EventInventory updatedInventory = eventInventoryRepository.findByEventId(eventId)
                    .orElseThrow(() -> new ResourceNotFoundException("Event inventory not found."));
            EventStatus effectiveStatus = eventService.recalculateStatus(event, updatedInventory.getAvailableSeats(), now);
            if (effectiveStatus != event.getStatus()) {
                event.setStatus(effectiveStatus);
                eventRepository.save(event);
            }

            BookingHistory history = new BookingHistory();
            history.setUserId(userId);
            history.setEventId(eventId);
            history.setHoldId(savedHold.getId());
            history.setAction("HOLD_CREATED");
            history.setSeatsCount(requestedSeats);
            history.setDetails("Held " + requestedSeats + " seat(s) (" + savedHold.getHoldReference() + ").");
            bookingHistoryRepository.save(history);

            return toHoldResponse(savedHold, now);
        });

        analyticsService.track(
                "HOLD_CREATED",
                userId,
                null,
                Map.of("eventId", eventId, "seatsCount", requestedSeats),
                httpRequest
        );

        return response;
    }

    @Transactional(readOnly = true)
    public List<HoldResponse> getMyHolds(Long userId) {
        holdExpirationService.expireAllDueHolds();
        Instant now = Instant.now();
        return seatHoldRepository.findByUserIdWithEventOrderByCreatedAtDesc(userId)
                .stream()
                .map(h -> toHoldResponse(h, now))
                .toList();
    }

    @Transactional
    public HoldResponse getHoldById(Long userId, Long holdId) {
        SeatHold hold = seatHoldRepository.findByIdWithEventAndUser(holdId)
                .orElseThrow(() -> new ResourceNotFoundException("Hold not found."));

        if (!hold.getUser().getId().equals(userId)) {
            throw new UnauthorizedActionException("You are not authorized to access this hold.");
        }

        if (hold.getStatus() == HoldStatus.ACTIVE && !hold.getExpiresAt().isAfter(Instant.now())) {
            holdExpirationService.expireSingleHold(holdId);
            hold = seatHoldRepository.findByIdWithEventAndUser(holdId)
                    .orElseThrow(() -> new ResourceNotFoundException("Hold not found."));
        }

        return toHoldResponse(hold, Instant.now());
    }

    public HoldResponse cancelHold(Long userId, Long holdId, HttpServletRequest httpRequest) {
        SeatHold preCheck = seatHoldRepository.findByIdWithEventAndUser(holdId)
                .orElseThrow(() -> new ResourceNotFoundException("Hold not found."));

        if (!preCheck.getUser().getId().equals(userId)) {
            throw new UnauthorizedActionException("You are not authorized to cancel another user's hold.");
        }

        if (preCheck.getStatus() == HoldStatus.ACTIVE && !preCheck.getExpiresAt().isAfter(Instant.now())) {
            holdExpirationService.expireSingleHold(holdId);
            throw new ConflictException("HOLD_EXPIRED", "This hold has already expired and its seats were released.");
        }

        HoldResponse cancelledResponse = txTemplate.execute(status -> {
            Instant now = Instant.now();
            int updated = seatHoldRepository.cancelActiveHoldByOwner(holdId, userId, now);
            if (updated == 0) {
                SeatHold current = seatHoldRepository.findByIdWithEventAndUser(holdId)
                        .orElseThrow(() -> new ResourceNotFoundException("Hold not found."));
                if (current.getStatus() == HoldStatus.EXPIRED) {
                    throw new ConflictException("HOLD_EXPIRED", "This hold has already expired.");
                }
                if (current.getStatus() == HoldStatus.CONFIRMED) {
                    throw new ConflictException("HOLD_CONFIRMED", "This hold has already been confirmed into a booking.");
                }
                if (current.getStatus() == HoldStatus.CANCELLED) {
                    throw new ConflictException("HOLD_CANCELLED", "This hold has already been cancelled.");
                }
                throw new ConflictException("Unable to cancel hold in its current state.");
            }

            SeatHold hold = seatHoldRepository.findByIdWithEventAndUser(holdId)
                    .orElseThrow(() -> new ResourceNotFoundException("Hold not found."));
            Long eventId = hold.getEvent().getId();

            int restored = eventInventoryRepository.incrementAvailableSeats(eventId, hold.getSeatsCount(), now);
            if (restored == 0) {
                throw new IllegalStateException("Inventory invariant violated while cancelling hold " + holdId);
            }

            Event event = hold.getEvent();
            if (event.getStatus() == EventStatus.FULL
                    && now.isBefore(event.getBookingCloseAt())
                    && !now.isBefore(event.getBookingOpenAt())) {
                event.setStatus(EventStatus.OPEN);
                eventRepository.save(event);
            }

            BookingHistory history = new BookingHistory();
            history.setUserId(userId);
            history.setEventId(eventId);
            history.setHoldId(hold.getId());
            history.setAction("HOLD_CANCELLED");
            history.setSeatsCount(hold.getSeatsCount());
            history.setDetails("Cancelled hold " + hold.getHoldReference() + " and released " + hold.getSeatsCount() + " seat(s).");
            bookingHistoryRepository.save(history);

            return toHoldResponse(hold, now);
        });

        analyticsService.track(
                "HOLD_CANCELLED",
                userId,
                null,
                Map.of("holdId", holdId),
                httpRequest
        );

        return cancelledResponse;
    }

    public static HoldResponse toHoldResponse(SeatHold hold, Instant now) {
        long remaining = 0;
        if (hold.getStatus() == HoldStatus.ACTIVE && hold.getExpiresAt().isAfter(now)) {
            remaining = Duration.between(now, hold.getExpiresAt()).getSeconds();
        }
        return new HoldResponse(
                hold.getId(),
                hold.getHoldReference(),
                hold.getEvent().getId(),
                hold.getEvent().getName(),
                hold.getEvent().getVenue(),
                hold.getEvent().getBannerUrl(),
                hold.getEvent().getEventDate(),
                hold.getEvent().getEventTime(),
                hold.getUser().getId(),
                hold.getSeatsCount(),
                hold.getStatus(),
                hold.getCreatedAt(),
                hold.getExpiresAt(),
                remaining,
                now
        );
    }

    private String generateHoldReference() {
        return "HLD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}
