package com.seatsure.service;

import com.seatsure.dto.request.CancelBookingRequest;
import com.seatsure.dto.response.BookingResponse;
import com.seatsure.entity.*;
import com.seatsure.exception.*;
import com.seatsure.repository.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final SeatHoldRepository seatHoldRepository;
    private final EventInventoryRepository eventInventoryRepository;
    private final EventRepository eventRepository;
    private final IdempotencyRecordRepository idempotencyRecordRepository;
    private final BookingHistoryRepository bookingHistoryRepository;
    private final HoldExpirationService holdExpirationService;
    private final AnalyticsService analyticsService;
    private final TransactionTemplate txTemplate;

    public BookingService(BookingRepository bookingRepository,
                          SeatHoldRepository seatHoldRepository,
                          EventInventoryRepository eventInventoryRepository,
                          EventRepository eventRepository,
                          IdempotencyRecordRepository idempotencyRecordRepository,
                          BookingHistoryRepository bookingHistoryRepository,
                          HoldExpirationService holdExpirationService,
                          AnalyticsService analyticsService,
                          PlatformTransactionManager transactionManager) {
        this.bookingRepository = bookingRepository;
        this.seatHoldRepository = seatHoldRepository;
        this.eventInventoryRepository = eventInventoryRepository;
        this.eventRepository = eventRepository;
        this.idempotencyRecordRepository = idempotencyRecordRepository;
        this.bookingHistoryRepository = bookingHistoryRepository;
        this.holdExpirationService = holdExpirationService;
        this.analyticsService = analyticsService;
        this.txTemplate = new TransactionTemplate(transactionManager);
    }

    public BookingResponse confirmHold(Long userId, Long holdId, String idempotencyKey, HttpServletRequest httpRequest) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new BadRequestException("MISSING_IDEMPOTENCY_KEY", "Idempotency-Key header is required.");
        }
        String key = idempotencyKey.trim();

        // Fast-path idempotent retry check
        Optional<Booking> existingOpt = bookingRepository.findByIdempotencyKeyWithDetails(key);
        if (existingOpt.isPresent()) {
            Booking existing = existingOpt.get();
            validateIdempotencyOwnership(existing, userId, holdId);
            return toBookingResponse(existing, Instant.now());
        }

        boolean holdNeedsExpiryCleanup = false;
        try {
            BookingResponse response = txTemplate.execute(status -> {
                Instant now = Instant.now();

                Optional<Booking> recheck = bookingRepository.findByIdempotencyKey(key);
                if (recheck.isPresent()) {
                    Booking existing = recheck.get();
                    validateIdempotencyOwnership(existing, userId, holdId);
                    return toBookingResponse(existing, now);
                }

                SeatHold hold = seatHoldRepository.findByIdWithEventAndUser(holdId)
                        .orElseThrow(() -> new ResourceNotFoundException("Hold not found."));

                if (!hold.getUser().getId().equals(userId)) {
                    throw new UnauthorizedActionException("You are not authorized to confirm another user's hold.");
                }

                IdempotencyRecord record = new IdempotencyRecord();
                record.setIdempotencyKey(key);
                record.setUser(hold.getUser());
                record.setHold(hold);
                record.setStatus(IdempotencyStatus.IN_PROGRESS);
                idempotencyRecordRepository.saveAndFlush(record);

                // Atomic transition: ACTIVE & not expired -> CONFIRMED
                int confirmed = seatHoldRepository.confirmActiveHoldByOwner(holdId, userId, now);
                if (confirmed == 0) {
                    SeatHold current = seatHoldRepository.findByIdWithEventAndUser(holdId)
                            .orElseThrow(() -> new ResourceNotFoundException("Hold not found."));
                    if (current.getStatus() == HoldStatus.CONFIRMED) {
                        throw new ConflictException("HOLD_ALREADY_CONFIRMED", "This hold has already been confirmed.");
                    }
                    if (current.getStatus() == HoldStatus.CANCELLED) {
                        throw new ConflictException("HOLD_CANCELLED", "This hold was cancelled and cannot be confirmed.");
                    }
                    throw new ConflictException("HOLD_EXPIRED", "Your hold has expired and its seats have been released.");
                }

                Booking booking = new Booking();
                booking.setBookingReference(generateBookingReference(now));
                booking.setEvent(hold.getEvent());
                booking.setUser(hold.getUser());
                booking.setHold(hold);
                booking.setIdempotencyKey(key);
                booking.setSeatsCount(hold.getSeatsCount());
                booking.setStatus(BookingStatus.CONFIRMED);
                booking.setBookedAt(now);

                Booking savedBooking = bookingRepository.saveAndFlush(booking);

                record.setBooking(savedBooking);
                record.setStatus(IdempotencyStatus.COMPLETED);
                idempotencyRecordRepository.save(record);

                BookingHistory history = new BookingHistory();
                history.setUserId(userId);
                history.setEventId(hold.getEvent().getId());
                history.setHoldId(holdId);
                history.setBookingId(savedBooking.getId());
                history.setAction("BOOKING_CONFIRMED");
                history.setSeatsCount(hold.getSeatsCount());
                history.setDetails("Confirmed booking " + savedBooking.getBookingReference() + " for " + hold.getSeatsCount() + " seat(s).");
                bookingHistoryRepository.save(history);

                return toBookingResponse(savedBooking, now);
            });

            analyticsService.track(
                    "BOOKING_CONFIRMED",
                    userId,
                    null,
                    Map.of("holdId", holdId, "bookingReference", response.bookingReference()),
                    httpRequest
            );
            return response;

        } catch (ConflictException ex) {
            if ("HOLD_EXPIRED".equals(ex.getCode())) {
                holdNeedsExpiryCleanup = true;
            }
            if (holdNeedsExpiryCleanup) {
                holdExpirationService.expireSingleHold(holdId);
            }
            throw ex;
        } catch (DataIntegrityViolationException ex) {
            // Handle simultaneous requests carrying the exact same Idempotency-Key or targeting the same hold
            Booking existing = waitForCommittedIdempotentBooking(key);
            if (existing != null) {
                validateIdempotencyOwnership(existing, userId, holdId);
                return toBookingResponse(existing, Instant.now());
            }
            Optional<Booking> byHold = bookingRepository.findByHoldId(holdId);
            if (byHold.isPresent()) {
                throw new ConflictException("HOLD_ALREADY_CONFIRMED", "This hold has already been confirmed.");
            }
            throw new ConflictException("CONFIRMATION_CONFLICT", "Concurrent confirmation conflict detected. Please retry.");
        }
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(Long userId) {
        Instant now = Instant.now();
        return bookingRepository.findByUserIdWithDetailsOrderByBookedAtDesc(userId)
                .stream()
                .map(b -> toBookingResponse(b, now))
                .toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long userId, Long bookingId) {
        Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

        if (!booking.getUser().getId().equals(userId)) {
            throw new UnauthorizedActionException("You are not authorized to view another user's booking.");
        }
        return toBookingResponse(booking, Instant.now());
    }

    public BookingResponse cancelBooking(Long userId, Long bookingId, CancelBookingRequest request, HttpServletRequest httpRequest) {
        String reason = request != null && request.reason() != null && !request.reason().isBlank()
                ? request.reason().trim()
                : "Cancelled by user";

        BookingResponse cancelled = txTemplate.execute(status -> {
            Instant now = Instant.now();
            Booking booking = bookingRepository.findByIdWithDetails(bookingId)
                    .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

            if (!booking.getUser().getId().equals(userId)) {
                throw new UnauthorizedActionException("You are not authorized to cancel another user's booking.");
            }

            if (booking.getStatus() == BookingStatus.CANCELLED) {
                throw new ConflictException("BOOKING_ALREADY_CANCELLED", "This booking has already been cancelled.");
            }

            Event event = booking.getEvent();
            if (!isBookingCancellableNow(event, now)) {
                throw new ConflictException(
                        "CANCELLATION_NOT_ELIGIBLE",
                        "This booking is no longer eligible for cancellation under the event policy: " + event.getCancellationPolicy()
                );
            }

            int updated = bookingRepository.cancelConfirmedBookingByOwner(bookingId, userId, reason, now);
            if (updated == 0) {
                throw new ConflictException("BOOKING_ALREADY_CANCELLED", "This booking has already been cancelled.");
            }

            int restored = eventInventoryRepository.incrementAvailableSeats(event.getId(), booking.getSeatsCount(), now);
            if (restored == 0) {
                throw new IllegalStateException("Inventory invariant violated while cancelling booking " + bookingId);
            }

            if (event.getStatus() == EventStatus.FULL
                    && now.isBefore(event.getBookingCloseAt())
                    && !now.isBefore(event.getBookingOpenAt())) {
                event.setStatus(EventStatus.OPEN);
                eventRepository.save(event);
            }

            BookingHistory history = new BookingHistory();
            history.setUserId(userId);
            history.setEventId(event.getId());
            history.setHoldId(booking.getHold().getId());
            history.setBookingId(bookingId);
            history.setAction("BOOKING_CANCELLED");
            history.setSeatsCount(booking.getSeatsCount());
            history.setDetails("Cancelled booking " + booking.getBookingReference() + " and released " + booking.getSeatsCount() + " seat(s).");
            bookingHistoryRepository.save(history);

            Booking refreshed = bookingRepository.findByIdWithDetails(bookingId)
                    .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));
            return toBookingResponse(refreshed, now);
        });

        analyticsService.track(
                "BOOKING_CANCELLED",
                userId,
                null,
                Map.of("bookingId", bookingId),
                httpRequest
        );

        return cancelled;
    }

    private void validateIdempotencyOwnership(Booking existing, Long userId, Long holdId) {
        if (!existing.getUser().getId().equals(userId) || !existing.getHold().getId().equals(holdId)) {
            throw new ConflictException("IDEMPOTENCY_KEY_MISMATCH", "Idempotency key belongs to a different hold or user.");
        }
    }

    private Booking waitForCommittedIdempotentBooking(String key) {
        for (int attempt = 0; attempt < 10; attempt++) {
            Optional<Booking> found = bookingRepository.findByIdempotencyKeyWithDetails(key);
            if (found.isPresent()) {
                return found.get();
            }
            try {
                Thread.sleep(40);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                break;
            }
        }
        return null;
    }

    public static boolean isBookingCancellableNow(Event event, Instant now) {
        if (!Boolean.TRUE.equals(event.getCancellationAllowed())) {
            return false;
        }
        if (event.getStatus() == EventStatus.COMPLETED || event.getStatus() == EventStatus.CANCELLED) {
            return false;
        }
        Instant eventStart = LocalDateTime.of(event.getEventDate(), event.getEventTime()).toInstant(ZoneOffset.UTC);
        Instant cutoff = eventStart.minus(event.getCancellationCutoffHours(), ChronoUnit.HOURS);
        return now.isBefore(cutoff);
    }

    public static BookingResponse toBookingResponse(Booking booking, Instant now) {
        Event event = booking.getEvent();
        boolean cancellable = booking.getStatus() == BookingStatus.CONFIRMED && isBookingCancellableNow(event, now);
        return new BookingResponse(
                booking.getId(),
                booking.getBookingReference(),
                booking.getHold().getId(),
                booking.getHold().getHoldReference(),
                event.getId(),
                event.getName(),
                event.getVenue(),
                event.getLocation(),
                event.getBannerUrl(),
                event.getEventDate(),
                event.getEventTime(),
                event.getCancellationPolicy(),
                cancellable,
                booking.getUser().getId(),
                booking.getUser().getFullName(),
                booking.getUser().getEmail(),
                booking.getSeatsCount(),
                booking.getStatus(),
                booking.getIdempotencyKey(),
                booking.getBookedAt(),
                booking.getCancelledAt(),
                booking.getCancellationReason()
        );
    }

    private String generateBookingReference(Instant now) {
        String datePart = DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC).format(now);
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "SS-" + datePart + "-" + suffix;
    }
}
