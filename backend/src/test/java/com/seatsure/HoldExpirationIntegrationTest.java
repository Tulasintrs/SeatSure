package com.seatsure;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.request.CreateHoldRequest;
import com.seatsure.entity.EventInventory;
import com.seatsure.entity.HoldStatus;
import com.seatsure.entity.Role;
import com.seatsure.entity.SeatHold;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HoldExpirationIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void expiredHoldReleasesSeatsExactlyOnceAndBlocksConfirmation() throws Exception {
        String orgToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "Org Exp", "orgexp@test.com", Role.ORGANIZER);
        long eventId = TestDataHelper.createEvent(mockMvc, objectMapper, orgToken, "Expiry Event", 5);

        String userToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "User Exp", "uexp@test.com", Role.USER);

        MvcResult holdRes = mockMvc.perform(post("/api/events/{eventId}/holds", eventId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateHoldRequest(3))))
                .andExpect(status().isCreated())
                .andReturn();

        long holdId = objectMapper.readTree(holdRes.getResponse().getContentAsString()).get("id").asLong();
        assertThat(inventoryRepository.findByEventId(eventId).orElseThrow().getAvailableSeats()).isEqualTo(2);

        // Simulate elapsed 2-minute timeout in DB
        SeatHold hold = seatHoldRepository.findById(holdId).orElseThrow();
        hold.setExpiresAt(Instant.now().minusSeconds(5));
        seatHoldRepository.saveAndFlush(hold);

        // Run expiration twice to verify seats are released only once
        int firstReleased = holdExpirationService.expireAllDueHolds();
        int secondReleased = holdExpirationService.expireAllDueHolds();

        assertThat(firstReleased).isEqualTo(1);
        assertThat(secondReleased).isZero();

        SeatHold refreshedHold = seatHoldRepository.findById(holdId).orElseThrow();
        assertThat(refreshedHold.getStatus()).isEqualTo(HoldStatus.EXPIRED);

        EventInventory inv = inventoryRepository.findByEventId(eventId).orElseThrow();
        assertThat(inv.getAvailableSeats()).isEqualTo(5);

        // Attempting to confirm expired hold must fail with 409 Conflict
        mockMvc.perform(post("/api/holds/{holdId}/confirm", holdId)
                        .header("Authorization", "Bearer " + userToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString()))
                .andExpect(status().isConflict());

        assertThat(bookingRepository.count()).isZero();
    }
}
