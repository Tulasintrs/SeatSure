package com.seatsure.service;

import com.seatsure.dto.response.*;
import com.seatsure.entity.*;
import com.seatsure.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class DashboardService {

    private final BookingRepository bookingRepository;
    private final SeatHoldRepository seatHoldRepository;
    private final BookingHistoryRepository bookingHistoryRepository;
    private final EventRepository eventRepository;
    private final EventService eventService;
    private final HoldExpirationService holdExpirationService;

    public DashboardService(BookingRepository bookingRepository,
                            SeatHoldRepository seatHoldRepository,
                            BookingHistoryRepository bookingHistoryRepository,
                            EventRepository eventRepository,
                            EventService eventService,
                            HoldExpirationService holdExpirationService) {
        this.bookingRepository = bookingRepository;
        this.seatHoldRepository = seatHoldRepository;
        this.bookingHistoryRepository = bookingHistoryRepository;
        this.eventRepository = eventRepository;
        this.eventService = eventService;
        this.holdExpirationService = holdExpirationService;
    }

    @Transactional
    public UserDashboardResponse getUserDashboard(Long userId) {
        holdExpirationService.expireAllDueHolds();
        Instant now = Instant.now();
        LocalDate today = LocalDate.now();

        List<Booking> allBookings = bookingRepository.findByUserIdWithDetailsOrderByBookedAtDesc(userId);
        List<BookingResponse> upcoming = allBookings.stream()
                .filter(b -> b.getStatus() == BookingStatus.CONFIRMED && !b.getEvent().getEventDate().isBefore(today))
                .map(b -> BookingService.toBookingResponse(b, now))
                .toList();

        long cancelledCount = allBookings.stream().filter(b -> b.getStatus() == BookingStatus.CANCELLED).count();

        List<HoldResponse> activeHolds = seatHoldRepository.findByUserIdWithEventOrderByCreatedAtDesc(userId)
                .stream()
                .filter(h -> h.getStatus() == HoldStatus.ACTIVE && h.getExpiresAt().isAfter(now))
                .map(h -> HoldService.toHoldResponse(h, now))
                .toList();

        Map<Long, String> eventNames = new HashMap<>();
        List<BookingHistory> historyList = bookingHistoryRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId);
        List<BookingHistoryResponse> historyResponses = historyList.stream()
                .map(h -> {
                    String name = eventNames.computeIfAbsent(h.getEventId(),
                            id -> eventRepository.findById(id).map(Event::getName).orElse("Event #" + id));
                    return new BookingHistoryResponse(
                            h.getId(),
                            h.getEventId(),
                            name,
                            h.getHoldId(),
                            h.getBookingId(),
                            h.getAction(),
                            h.getSeatsCount(),
                            h.getDetails(),
                            h.getCreatedAt()
                    );
                })
                .toList();

        List<EventResponse> recommended = eventRepository.findByStatusInOrderByEventDateAsc(List.of(EventStatus.OPEN, EventStatus.UPCOMING))
                .stream()
                .limit(4)
                .map(eventService::buildEventResponse)
                .toList();

        return new UserDashboardResponse(
                allBookings.size(),
                activeHolds.size(),
                upcoming.size(),
                cancelledCount,
                upcoming,
                activeHolds,
                historyResponses,
                recommended
        );
    }

    @Transactional
    public OrganizerDashboardResponse getOrganizerDashboard(Long organizerId) {
        holdExpirationService.expireAllDueHolds();
        Instant now = Instant.now();

        List<Event> organizerEvents = eventRepository.findByOrganizerIdOrderByEventDateAsc(organizerId);
        List<EventResponse> eventResponses = organizerEvents.stream()
                .map(eventService::buildEventResponse)
                .toList();

        long totalCapacity = 0;
        long availableSeats = 0;
        long activeHoldsSeats = 0;
        long confirmedBookingsSeats = 0;

        List<OrganizerDashboardResponse.EventPerformanceItem> performance = new ArrayList<>();
        for (EventResponse er : eventResponses) {
            totalCapacity += er.totalCapacity();
            availableSeats += er.availableSeats();
            activeHoldsSeats += er.activeHoldsSeats();
            confirmedBookingsSeats += er.confirmedBookingsSeats();

            double occ = er.totalCapacity() > 0
                    ? Math.round(((double) er.confirmedBookingsSeats() / er.totalCapacity()) * 1000.0) / 10.0
                    : 0.0;

            performance.add(new OrganizerDashboardResponse.EventPerformanceItem(
                    er.id(),
                    er.name(),
                    er.totalCapacity(),
                    er.availableSeats(),
                    er.activeHoldsSeats(),
                    er.confirmedBookingsSeats(),
                    occ
            ));
        }

        long cancelledSeats = bookingRepository.sumSeatsByOrganizerIdAndStatus(organizerId, BookingStatus.CANCELLED);
        double totalOccupancy = totalCapacity > 0
                ? Math.round(((double) confirmedBookingsSeats / totalCapacity) * 1000.0) / 10.0
                : 0.0;

        List<BookingResponse> recentBookings = bookingRepository.findRecentByOrganizerId(organizerId)
                .stream()
                .limit(15)
                .map(b -> BookingService.toBookingResponse(b, now))
                .toList();

        return new OrganizerDashboardResponse(
                eventResponses.size(),
                totalCapacity,
                availableSeats,
                activeHoldsSeats,
                confirmedBookingsSeats,
                cancelledSeats,
                totalOccupancy,
                performance,
                recentBookings,
                eventResponses
        );
    }
}
