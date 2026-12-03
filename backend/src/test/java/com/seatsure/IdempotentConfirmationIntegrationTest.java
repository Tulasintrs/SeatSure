package com.seatsure;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.request.CreateHoldRequest;
import com.seatsure.entity.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class IdempotentConfirmationIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void sameIdempotencyKeyReturnsSameBookingAndPreventsDoubleBooking() throws Exception {
        String orgToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "Org Idemp", "orgid@test.com", Role.ORGANIZER);
        long eventId = TestDataHelper.createEvent(mockMvc, objectMapper, orgToken, "Idempotency Event", 10);

        String userToken = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "User Idemp", "uid@test.com", Role.USER);

        MvcResult holdRes = mockMvc.perform(post("/api/events/{eventId}/holds", eventId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateHoldRequest(2))))
                .andExpect(status().isCreated())
                .andReturn();
        long holdId = objectMapper.readTree(holdRes.getResponse().getContentAsString()).get("id").asLong();

        String idemKey = UUID.randomUUID().toString();

        // Concurrent retries with identical Idempotency-Key
        int threads = 5;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<String>> results = new ArrayList<>();

        for (int i = 0; i < threads; i++) {
            results.add(pool.submit(() -> {
                start.await();
                MvcResult res = mockMvc.perform(post("/api/holds/{holdId}/confirm", holdId)
                                .header("Authorization", "Bearer " + userToken)
                                .header("Idempotency-Key", idemKey))
                        .andExpect(status().isOk())
                        .andReturn();
                JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
                return json.get("bookingReference").asText();
            }));
        }

        start.countDown();
        List<String> refs = new ArrayList<>();
        for (Future<String> f : results) {
            refs.add(f.get(15, TimeUnit.SECONDS));
        }
        pool.shutdown();

        assertThat(refs).hasSize(5);
        assertThat(refs.stream().distinct().count()).isEqualTo(1);
        assertThat(bookingRepository.count()).isEqualTo(1);
        assertThat(inventoryRepository.findByEventId(eventId).orElseThrow().getAvailableSeats()).isEqualTo(8);

        // Confirming the same hold with a DIFFERENT Idempotency-Key must be rejected
        mockMvc.perform(post("/api/holds/{holdId}/confirm", holdId)
                        .header("Authorization", "Bearer " + userToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString()))
                .andExpect(status().isConflict());

        assertThat(bookingRepository.count()).isEqualTo(1);
    }
}
