package com.seatsure.service;

import com.seatsure.entity.*;
import com.seatsure.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class HoldExpirationService {

    private static final Logger log = LoggerFactory.getLogger(HoldExpirationService.class);

    private final SeatHoldRepository seatHoldRepository;
    private final EventInventoryRepository eventInventoryRepository;
    private final EventRepository eventRepository;
    private final BookingHistoryRepository bookingHistoryRepository;
    private final AnalyticsService analyticsService;
    private final TransactionTemplate requiresNewTx;

    public HoldExpirationService(SeatHoldRepository seatHoldRepository,
                                 EventInventoryRepository eventInventoryRepository,
                                 EventRepository eventRepository,
                                 BookingHistoryRepository bookingHistoryRepository,
                                 AnalyticsService analyticsService,
                                 PlatformTransactionManager transactionManager) {
        this.seatHoldRepository = seatHoldRepository;
        this.eventInventoryRepository = eventInventoryRepository;
        this.eventRepository = eventRepository;
        this.bookingHistoryRepository = bookingHistoryRepository;
        this.analyticsService = analyticsService;

        this.requiresNewTx = new TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public int expireAllDueHolds() {
        List<Long> dueIds = seatHoldRepository.findExpiredActiveHoldIds(Instant.now());
        int released = 0;
        for (Long holdId : dueIds) {
            if (expireSingleHold(holdId)) {
                released++;
            }
        }
        if (released > 0) {
            log.info("Expired and released {} due seat hold(s).", released);
        }
        return released;
    }

    public int expireDueHoldsForEvent(Long eventId) {
        List<Long> dueIds = seatHoldRepository.findExpiredActiveHoldIdsByEvent(eventId, Instant.now());
        int released = 0;
        for (Long holdId : dueIds) {
            if (expireSingleHold(holdId)) {
                released++;
            }
        }
        return released;
    }

    /**
     * Atomically transitions a single ACTIVE expired hold to EXPIRED and restores
     * its seats to event_inventory exactly once.
     */
    public boolean expireSingleHold(Long holdId) {
        Map<String, Object> expiredMeta = requiresNewTx.execute(status -> {
            Instant now = Instant.now();
            int transitioned = seatHoldRepository.markHoldExpiredIfDue(holdId, now);
            if (transitioned == 0) {
                return null;
            }

            SeatHold hold = seatHoldRepository.findByIdWithEventAndUser(holdId).orElse(null);
            if (hold == null) {
                return null;
            }

            Long eventId = hold.getEvent().getId();
            int seats = hold.getSeatsCount();

            int restored = eventInventoryRepository.incrementAvailableSeats(eventId, seats, now);
            if (restored == 0) {
                throw new IllegalStateException("Inventory invariant violated while releasing hold " + holdId);
            }

            Event event = hold.getEvent();
            if (event.getStatus() == EventStatus.FULL
                    && now.isBefore(event.getBookingCloseAt())
                    && !now.isBefore(event.getBookingOpenAt())) {
                event.setStatus(EventStatus.OPEN);
                eventRepository.save(event);
            }

            BookingHistory history = new BookingHistory();
            history.setUserId(hold.getUser().getId());
            history.setEventId(eventId);
            history.setHoldId(hold.getId());
            history.setAction("HOLD_EXPIRED");
            history.setSeatsCount(seats);
            history.setDetails("Hold " + hold.getHoldReference() + " expired automatically after timeout.");
            bookingHistoryRepository.save(history);

            return Map.of(
                    "userId", hold.getUser().getId(),
                    "role", hold.getUser().getRole().name(),
                    "eventId", eventId,
                    "holdId", holdId,
                    "seats", seats
            );
        });

        if (expiredMeta != null) {
            analyticsService.track(
                    "HOLD_EXPIRED",
                    (Long) expiredMeta.get("userId"),
                    (String) expiredMeta.get("role"),
                    Map.of(
                            "eventId", expiredMeta.get("eventId"),
                            "holdId", expiredMeta.get("holdId"),
                            "seats", expiredMeta.get("seats")
                    ),
                    null
            );
            return true;
        }
        return false;
    }
}
