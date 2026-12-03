package com.seatsure;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.request.CreateHoldRequest;
import com.seatsure.dto.request.EventRequest;
import com.seatsure.dto.request.LoginRequest;
import com.seatsure.dto.request.RegisterRequest;
import com.seatsure.entity.EventCategory;
import com.seatsure.entity.EventStatus;
import com.seatsure.entity.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SecurityAndOwnershipIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void enforcesAuthRolesAndStrictOwnershipBoundaries() throws Exception {
        String orgToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "Org Sec", "orgsec@test.com", Role.ORGANIZER);
        long eventId = TestDataHelper.createEvent(mockMvc, objectMapper, orgToken, "Security Event", 10);

        String userAToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "User A", "seca@test.com", Role.USER);
        String userBToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "User B", "secb@test.com", Role.USER);

        // Duplicate registration rejected
        RegisterRequest dup = new RegisterRequest("User A2", "seca@test.com", null, "Strong@123", "Strong@123", Role.USER, true);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dup)))
                .andExpect(status().isConflict());

        // Invalid credentials rejected
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("seca@test.com", "Wrong@123", false))))
                .andExpect(status().isUnauthorized());

        // Invalid JWT rejected
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());

        // Regular USER cannot create an event
        EventRequest req = new EventRequest(
                "Unauthorized Event", "Description long enough", EventCategory.TECHNOLOGY,
                "Venue", "City", LocalDate.now().plusDays(5), LocalTime.of(12, 0), 10, null,
                Instant.now().minus(1, ChronoUnit.HOURS), Instant.now().plus(4, ChronoUnit.DAYS),
                "Policy", true, 24, EventStatus.OPEN
        );
        mockMvc.perform(post("/api/events")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isForbidden());

        // User A creates a hold and confirms it
        MvcResult holdRes = mockMvc.perform(post("/api/events/{eventId}/holds", eventId)
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateHoldRequest(2))))
                .andExpect(status().isCreated())
                .andReturn();
        long holdId = objectMapper.readTree(holdRes.getResponse().getContentAsString()).get("id").asLong();

        // User B cannot view, cancel, or confirm User A's hold
        mockMvc.perform(get("/api/holds/{holdId}", holdId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/holds/{holdId}", holdId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/holds/{holdId}/confirm", holdId)
                        .header("Authorization", "Bearer " + userBToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString()))
                .andExpect(status().isForbidden());

        // User A confirms hold
        MvcResult bookingRes = mockMvc.perform(post("/api/holds/{holdId}/confirm", holdId)
                        .header("Authorization", "Bearer " + userAToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString()))
                .andExpect(status().isOk())
                .andReturn();
        long bookingId = objectMapper.readTree(bookingRes.getResponse().getContentAsString()).get("id").asLong();

        // User B cannot view or cancel User A's booking
        mockMvc.perform(get("/api/bookings/{bookingId}", bookingId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/bookings/{bookingId}", bookingId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
    }
}
