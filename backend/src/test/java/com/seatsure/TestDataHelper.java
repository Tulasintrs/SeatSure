package com.seatsure;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.request.EventRequest;
import com.seatsure.dto.request.LoginRequest;
import com.seatsure.dto.request.RegisterRequest;
import com.seatsure.entity.EventCategory;
import com.seatsure.entity.EventStatus;
import com.seatsure.entity.Role;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public final class TestDataHelper {

    private TestDataHelper() {}

    public static String registerAndLogin(MockMvc mockMvc, ObjectMapper mapper,
                                          String fullName, String email, Role role) throws Exception {
        RegisterRequest reg = new RegisterRequest(
                fullName,
                email,
                "+1-555-0100",
                "Strong@123",
                "Strong@123",
                role,
                true
        );
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        LoginRequest login = new LoginRequest(email, "Strong@123", false);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = mapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    public static long createEvent(MockMvc mockMvc, ObjectMapper mapper, String organizerToken,
                                   String name, int capacity) throws Exception {
        Instant now = Instant.now();
        EventRequest req = new EventRequest(
                name,
                "High-concurrency test event with limited seat capacity.",
                EventCategory.TECHNOLOGY,
                "Test Auditorium",
                "San Francisco, CA",
                LocalDate.now().plusDays(10),
                LocalTime.of(14, 0),
                capacity,
                null,
                now.minus(1, ChronoUnit.HOURS),
                now.plus(9, ChronoUnit.DAYS),
                "Free cancellation up to 24 hours before event start.",
                true,
                24,
                EventStatus.OPEN
        );

        MvcResult result = mockMvc.perform(post("/api/events")
                        .header("Authorization", "Bearer " + organizerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();

        return mapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }
}
