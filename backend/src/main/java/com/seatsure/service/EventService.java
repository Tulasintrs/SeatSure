package com.seatsure.service;

import com.seatsure.dto.request.EventRequest;
import com.seatsure.dto.response.EventAvailabilityResponse;
import com.seatsure.dto.response.EventResponse;
import com.seatsure.dto.response.PagedResponse;
import com.seatsure.entity.*;
import com.seatsure.exception.BadRequestException;
import com.seatsure.exception.ConflictException;
import com.seatsure.exception.ResourceNotFoundException;
import com.seatsure.exception.UnauthorizedActionException;
import com.seatsure.repository.*;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final EventInventoryRepository inventoryRepository;
    private final UserRepository userRepository;
    private final SeatHoldRepository seatHoldRepository;
    private final BookingRepository bookingRepository;
    private final HoldExpirationService holdExpirationService;

    public EventService(EventRepository eventRepository,
                        EventInventoryRepository inventoryRepository,
                        UserRepository userRepository,
                        SeatHoldRepository seatHoldRepository,
                        BookingRepository bookingRepository,
                        HoldExpirationService holdExpirationService) {
        this.eventRepository = eventRepository;
        this.inventoryRepository = inventoryRepository;
        this.userRepository = userRepository;
        this.seatHoldRepository = seatHoldRepository;
        this.bookingRepository = bookingRepository;
        this.holdExpirationService = holdExpirationService;
    }

    @Transactional
    public EventResponse createEvent(Long organizerId, EventRequest request) {
        validateBookingWindow(request);
        User organizer = userRepository.findById(organizerId)
                .orElseThrow(() -> new ResourceNotFoundException("Organizer account not found."));

        if (organizer.getRole() != Role.ORGANIZER) {
            throw new UnauthorizedActionException("Only organizers can create events.");
        }

        Event event = new Event();
        event.setOrganizer(organizer);
        applyEventFields(event, request);
        event.setStatus(determineInitialStatus(request, Instant.now()));

        Event saved = eventRepository.save(event);

        EventInventory inventory = new EventInventory();
        inventory.setEvent(saved);
        inventory.setCapacity(request.totalCapacity());
        inventory.setAvailableSeats(request.totalCapacity());
        inventoryRepository.save(inventory);

        return toEventResponse(saved, inventory, 0, 0);
    }

    @Transactional
    public EventResponse updateEvent(Long organizerId, Long eventId, EventRequest request) {
        validateBookingWindow(request);
        holdExpirationService.expireDueHoldsForEvent(eventId);

        Event event = eventRepository.findByIdWithOrganizer(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found."));
        verifyOrganizerOwnership(event, organizerId);

        if (event.getStatus() == EventStatus.CANCELLED || event.getStatus() == EventStatus.COMPLETED) {
            throw new ConflictException("Cannot edit a cancelled or completed event.");
        }

        int oldCapacity = event.getTotalCapacity();
        int newCapacity = request.totalCapacity();
        if (newCapacity != oldCapacity) {
            int delta = newCapacity - oldCapacity;
            int adjusted = inventoryRepository.adjustCapacity(eventId, newCapacity, delta, Instant.now());
            if (adjusted == 0) {
                throw new ConflictException(
                        "Cannot reduce capacity to " + newCapacity + " because seats are already held or booked."
                );
            }
        }

        applyEventFields(event, request);
        EventInventory inventory = inventoryRepository.findByEventId(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event inventory not found."));

        if (request.status() != null && (request.status() == EventStatus.CLOSED || request.status() == EventStatus.CANCELLED)) {
            event.setStatus(request.status());
        } else {
            event.setStatus(recalculateStatus(event, inventory.getAvailableSeats(), Instant.now()));
        }

        Event saved = eventRepository.save(event);
        return buildEventResponse(saved);
    }

    @Transactional
    public EventResponse closeEventBookings(Long organizerId, Long eventId) {
        Event event = eventRepository.findByIdWithOrganizer(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found."));
        verifyOrganizerOwnership(event, organizerId);

        if (event.getStatus() == EventStatus.CANCELLED || event.getStatus() == EventStatus.COMPLETED) {
            throw new ConflictException("Cannot close an event that is already cancelled or completed.");
        }
        event.setStatus(EventStatus.CLOSED);
        return buildEventResponse(eventRepository.save(event));
    }

    @Transactional
    public EventResponse cancelEvent(Long organizerId, Long eventId) {
        Event event = eventRepository.findByIdWithOrganizer(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found."));
        verifyOrganizerOwnership(event, organizerId);

        if (event.getStatus() == EventStatus.COMPLETED) {
            throw new ConflictException("Completed events cannot be cancelled.");
        }
        event.setStatus(EventStatus.CANCELLED);
        return buildEventResponse(eventRepository.save(event));
    }

    @Transactional
    public void deleteEvent(Long organizerId, Long eventId) {
        holdExpirationService.expireDueHoldsForEvent(eventId);
        Event event = eventRepository.findByIdWithOrganizer(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found."));
        verifyOrganizerOwnership(event, organizerId);

        int activeHolds = seatHoldRepository.sumSeatsByEventIdAndStatus(eventId, HoldStatus.ACTIVE);
        int confirmedBookings = bookingRepository.sumSeatsByEventIdAndStatus(eventId, BookingStatus.CONFIRMED);

        if (activeHolds > 0 || confirmedBookings > 0) {
            throw new ConflictException(
                    "Cannot delete this event while active holds or confirmed bookings exist. Close or cancel the event instead."
            );
        }

        eventRepository.delete(event);
    }

    @Transactional
    public EventResponse getEventDetails(Long eventId) {
        holdExpirationService.expireDueHoldsForEvent(eventId);
        Event event = eventRepository.findByIdWithOrganizer(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found."));
        return buildEventResponse(event);
    }

    @Transactional
    public EventAvailabilityResponse getEventAvailability(Long eventId) {
        holdExpirationService.expireDueHoldsForEvent(eventId);
        Event event = eventRepository.findByIdWithOrganizer(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found."));
        EventInventory inventory = inventoryRepository.findByEventId(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event inventory not found."));

        int activeHolds = seatHoldRepository.sumSeatsByEventIdAndStatus(eventId, HoldStatus.ACTIVE);
        int confirmedBookings = bookingRepository.sumSeatsByEventIdAndStatus(eventId, BookingStatus.CONFIRMED);
        Instant now = Instant.now();
        EventStatus effectiveStatus = recalculateStatus(event, inventory.getAvailableSeats(), now);
        boolean bookable = effectiveStatus == EventStatus.OPEN && inventory.getAvailableSeats() > 0;

        String msg;
        if (effectiveStatus == EventStatus.CANCELLED) {
            msg = "This event has been cancelled by the organizer.";
        } else if (effectiveStatus == EventStatus.COMPLETED) {
            msg = "This event has already concluded.";
        } else if (effectiveStatus == EventStatus.CLOSED) {
            msg = "Bookings for this event are currently closed.";
        } else if (effectiveStatus == EventStatus.UPCOMING) {
            msg = "Bookings open on " + event.getBookingOpenAt() + ".";
        } else if (inventory.getAvailableSeats() == 0) {
            msg = activeHolds > 0
                    ? "All seats are currently held or booked. Check back shortly in case a temporary hold expires."
                    : "Sold out! No seats remaining.";
        } else if (inventory.getAvailableSeats() <= 5) {
            msg = "Hurry! Only " + inventory.getAvailableSeats() + " seat(s) left.";
        } else {
            msg = inventory.getAvailableSeats() + " seat(s) available for instant 2-minute hold.";
        }

        return new EventAvailabilityResponse(
                eventId,
                effectiveStatus,
                inventory.getCapacity(),
                inventory.getAvailableSeats(),
                activeHolds,
                confirmedBookings,
                bookable,
                msg,
                now
        );
    }

    @Transactional
    public PagedResponse<EventResponse> searchEvents(
            String query,
            EventCategory category,
            LocalDate date,
            String venue,
            String sortBy,
            int page,
            int size
    ) {
        holdExpirationService.expireAllDueHolds();

        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        Specification<Event> spec = (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("venue")), pattern)
                ));
            }
            if (category != null) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (date != null) {
                predicates.add(cb.equal(root.get("eventDate"), date));
            }
            if (venue != null && !venue.isBlank()) {
                predicates.add(cb.like(cb.lower(root.get("venue")), "%" + venue.trim().toLowerCase() + "%"));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        if ("availability".equalsIgnoreCase(sortBy)) {
            List<Event> allMatching = eventRepository.findAll(spec);
            List<EventResponse> mapped = allMatching.stream()
                    .map(this::buildEventResponse)
                    .sorted(Comparator.comparingInt(EventResponse::availableSeats).reversed()
                            .thenComparing(EventResponse::eventDate))
                    .toList();

            int start = Math.min(safePage * safeSize, mapped.size());
            int end = Math.min(start + safeSize, mapped.size());
            List<EventResponse> slice = mapped.subList(start, end);
            int totalPages = (int) Math.ceil((double) mapped.size() / safeSize);

            return new PagedResponse<>(
                    slice,
                    safePage,
                    safeSize,
                    mapped.size(),
                    totalPages,
                    safePage == 0,
                    safePage >= Math.max(totalPages - 1, 0)
            );
        }

        Sort sort = "date".equalsIgnoreCase(sortBy)
                ? Sort.by(Sort.Direction.ASC, "eventDate", "eventTime")
                : Sort.by(Sort.Direction.DESC, "createdAt");

        Pageable pageable = PageRequest.of(safePage, safeSize, sort);
        Page<Event> eventPage = eventRepository.findAll(spec, pageable);
        List<EventResponse> content = eventPage.getContent().stream().map(this::buildEventResponse).toList();

        return new PagedResponse<>(
                content,
                eventPage.getNumber(),
                eventPage.getSize(),
                eventPage.getTotalElements(),
                eventPage.getTotalPages(),
                eventPage.isFirst(),
                eventPage.isLast()
        );
    }

    public EventResponse buildEventResponse(Event event) {
        EventInventory inventory = inventoryRepository.findByEventId(event.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Event inventory missing for event " + event.getId()));
        int activeHolds = seatHoldRepository.sumSeatsByEventIdAndStatus(event.getId(), HoldStatus.ACTIVE);
        int confirmed = bookingRepository.sumSeatsByEventIdAndStatus(event.getId(), BookingStatus.CONFIRMED);
        EventStatus effectiveStatus = recalculateStatus(event, inventory.getAvailableSeats(), Instant.now());
        if (effectiveStatus != event.getStatus()) {
            event.setStatus(effectiveStatus);
        }
        return toEventResponse(event, inventory, activeHolds, confirmed);
    }

    public EventStatus recalculateStatus(Event event, int availableSeats, Instant now) {
        if (event.getStatus() == EventStatus.CANCELLED || event.getStatus() == EventStatus.CLOSED) {
            return event.getStatus();
        }
        Instant eventInstant = LocalDateTime.of(event.getEventDate(), event.getEventTime()).toInstant(ZoneOffset.UTC);
        if (now.isAfter(eventInstant)) {
            return EventStatus.COMPLETED;
        }
        if (now.isBefore(event.getBookingOpenAt())) {
            return EventStatus.UPCOMING;
        }
        if (now.isAfter(event.getBookingCloseAt())) {
            return EventStatus.CLOSED;
        }
        if (availableSeats <= 0) {
            return EventStatus.FULL;
        }
        return EventStatus.OPEN;
    }

    private void verifyOrganizerOwnership(Event event, Long organizerId) {
        if (!event.getOrganizer().getId().equals(organizerId)) {
            throw new UnauthorizedActionException("You can only manage events that you created.");
        }
    }

    private void validateBookingWindow(EventRequest request) {
        if (!request.bookingCloseAt().isAfter(request.bookingOpenAt())) {
            throw new BadRequestException("Booking closing date/time must be after booking opening date/time.");
        }
    }

    private void applyEventFields(Event event, EventRequest request) {
        event.setName(request.name().trim());
        event.setDescription(request.description().trim());
        event.setCategory(request.category());
        event.setVenue(request.venue().trim());
        event.setLocation(request.location() != null ? request.location().trim() : null);
        event.setEventDate(request.eventDate());
        event.setEventTime(request.eventTime());
        event.setTotalCapacity(request.totalCapacity());
        event.setBannerUrl(request.bannerUrl() != null && !request.bannerUrl().isBlank() ? request.bannerUrl().trim() : null);
        event.setBookingOpenAt(request.bookingOpenAt());
        event.setBookingCloseAt(request.bookingCloseAt());
        event.setCancellationPolicy(request.cancellationPolicy().trim());
        event.setCancellationAllowed(request.cancellationAllowed() == null || request.cancellationAllowed());
        event.setCancellationCutoffHours(request.cancellationCutoffHours() != null ? request.cancellationCutoffHours() : 24);
    }

    private EventStatus determineInitialStatus(EventRequest request, Instant now) {
        if (request.status() == EventStatus.CLOSED || request.status() == EventStatus.CANCELLED) {
            return request.status();
        }
        if (now.isBefore(request.bookingOpenAt())) {
            return EventStatus.UPCOMING;
        }
        if (now.isAfter(request.bookingCloseAt())) {
            return EventStatus.CLOSED;
        }
        return EventStatus.OPEN;
    }

    private EventResponse toEventResponse(Event event, EventInventory inventory, int activeHolds, int confirmedBookings) {
        return new EventResponse(
                event.getId(),
                event.getOrganizer().getId(),
                event.getOrganizer().getFullName(),
                event.getName(),
                event.getDescription(),
                event.getCategory(),
                event.getVenue(),
                event.getLocation(),
                event.getEventDate(),
                event.getEventTime(),
                inventory.getCapacity(),
                inventory.getAvailableSeats(),
                activeHolds,
                confirmedBookings,
                event.getBannerUrl(),
                event.getBookingOpenAt(),
                event.getBookingCloseAt(),
                event.getCancellationPolicy(),
                event.getCancellationAllowed(),
                event.getCancellationCutoffHours(),
                event.getStatus(),
                event.getCreatedAt()
        );
    }
}
