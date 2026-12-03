package com.seatsure;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.request.CreateHoldRequest;
import com.seatsure.dto.request.EventRequest;
import com.seatsure.dto.request.UpdateProfileRequest;
import com.seatsure.entity.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CancellationAndReconciliationTest extends BaseIntegrationTest {

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void cancellingBookingReleasesInventoryOnceAndAnalyticsTracksLifecycle() throws Exception {
        String orgToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "Org Can", "orgcan@test.com", Role.ORGANIZER);
        long eventId = TestDataHelper.createEvent(mockMvc, objectMapper, orgToken, "Cancel Test Event", 10);

        String userToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "User Can", "ucan@test.com", Role.USER);

        // Update profile to verify product analytics tracking
        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateProfileRequest("User Updated", "+1-555-9999"))))
                .andExpect(status().isOk());

        // Hold 4 seats and confirm
        MvcResult holdRes = mockMvc.perform(post("/api/events/{eventId}/holds", eventId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateHoldRequest(4))))
                .andExpect(status().isCreated())
                .andReturn();
        long holdId = objectMapper.readTree(holdRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult bookingRes = mockMvc.perform(post("/api/holds/{holdId}/confirm", holdId)
                        .header("Authorization", "Bearer " + userToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString()))
                .andExpect(status().isOk())
                .andReturn();
        long bookingId = objectMapper.readTree(bookingRes.getResponse().getContentAsString()).get("id").asLong();

        assertThat(inventoryRepository.findByEventId(eventId).orElseThrow().getAvailableSeats()).isEqualTo(6);

        // Organizer cannot shrink capacity below 4 booked seats
        EventRequest shrinkBad = new EventRequest(
                "Cancel Test Event", "High-concurrency test event with limited seat capacity.",
                EventCategory.TECHNOLOGY, "Test Auditorium", "San Francisco, CA",
                LocalDate.now().plusDays(10), LocalTime.of(14, 0), 3, null,
                Instant.now().minus(1, ChronoUnit.HOURS), Instant.now().plus(9, ChronoUnit.DAYS),
                "Free cancellation up to 24 hours before event start.", true, 24, EventStatus.OPEN
        );
        mockMvc.perform(put("/api/events/{id}", eventId)
                        .header("Authorization", "Bearer " + orgToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(shrinkBad)))
                .andExpect(status().isConflict());

        // Cancel booking once
        mockMvc.perform(delete("/api/bookings/{bookingId}", bookingId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        // Double cancellation rejected
        mockMvc.perform(delete("/api/bookings/{bookingId}", bookingId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isConflict());

        EventInventory inv = inventoryRepository.findByEventId(eventId).orElseThrow();
        int activeHoldSeats = seatHoldRepository.sumSeatsByEventIdAndStatus(eventId, HoldStatus.ACTIVE);
        int confirmedSeats = bookingRepository.sumSeatsByEventIdAndStatus(eventId, BookingStatus.CONFIRMED);

        assertThat(inv.getAvailableSeats()).isEqualTo(10);
        assertThat(activeHoldSeats).isZero();
        assertThat(confirmedSeats).isZero();
        assertThat(inv.getAvailableSeats() + activeHoldSeats + confirmedSeats).isEqualTo(inv.getCapacity());

        // Verify product analytics recorded ACCOUNT_CREATED, USER_SIGNED_IN, PROFILE_UPDATED, BOOKING_CONFIRMED, BOOKING_CANCELLED
        var trackedTypes = analyticsEventRepository.findAll().stream()
                .map(AnalyticsEvent::getEventType)
                .toList();
        assertThat(trackedTypes).contains("ACCOUNT_CREATED", "USER_SIGNED_IN", "PROFILE_UPDATED", "BOOKING_CONFIRMED", "BOOKING_CANCELLED");
    }
}
