package com.seatsure;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.seatsure.dto.request.CreateHoldRequest;
import com.seatsure.entity.BookingStatus;
import com.seatsure.entity.EventInventory;
import com.seatsure.entity.HoldStatus;
import com.seatsure.entity.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

class ConcurrencyBookingIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void shouldNeverOversellWhen25ConcurrentRequestsTarget10CapacityEvent() throws Exception {
        String organizerToken = TestDataHelper.registerAndLogin(
                mockMvc, objectMapper, "Org One", "org1@test.com", Role.ORGANIZER);
        long eventId = TestDataHelper.createEvent(mockMvc, objectMapper, organizerToken, "Capacity 10 Summit", 10);

        int totalThreads = 25;
        List<String> userTokens = new ArrayList<>();
        for (int i = 0; i < totalThreads; i++) {
            userTokens.add(TestDataHelper.registerAndLogin(
                    mockMvc, objectMapper, "User " + i, "user" + i + "@test.com", Role.USER));
        }

        ExecutorService pool = Executors.newFixedThreadPool(totalThreads);
        CountDownLatch ready = new CountDownLatch(totalThreads);
        CountDownLatch startGate = new CountDownLatch(1);
        AtomicInteger successCount = new AtomicInteger(0);
        AtomicInteger rejectedCount = new AtomicInteger(0);
        List<Future<?>> futures = new ArrayList<>();

        byte[] payload = objectMapper.writeValueAsBytes(new CreateHoldRequest(1));

        for (int i = 0; i < totalThreads; i++) {
            String token = userTokens.get(i);
            futures.add(pool.submit(() -> {
                ready.countDown();
                startGate.await();
                MvcResult res = mockMvc.perform(post("/api/events/{eventId}/holds", eventId)
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(payload))
                        .andReturn();
                int status = res.getResponse().getStatus();
                if (status == 201) {
                    successCount.incrementAndGet();
                } else if (status == 409) {
                    rejectedCount.incrementAndGet();
                } else {
                    throw new AssertionError("Unexpected status code: " + status + " body=" + res.getResponse().getContentAsString());
                }
                return null;
            }));
        }

        ready.await(10, TimeUnit.SECONDS);
        startGate.countDown();

        for (Future<?> f : futures) {
            f.get(30, TimeUnit.SECONDS);
        }
        pool.shutdown();

        assertThat(successCount.get()).isEqualTo(10);
        assertThat(rejectedCount.get()).isEqualTo(15);

        EventInventory inventory = inventoryRepository.findByEventId(eventId).orElseThrow();
        int activeHoldSeats = seatHoldRepository.sumSeatsByEventIdAndStatus(eventId, HoldStatus.ACTIVE);
        int confirmedSeats = bookingRepository.sumSeatsByEventIdAndStatus(eventId, BookingStatus.CONFIRMED);

        assertThat(inventory.getAvailableSeats()).isZero();
        assertThat(activeHoldSeats).isEqualTo(10);
        assertThat(confirmedSeats).isZero();
        assertThat(inventory.getAvailableSeats() + activeHoldSeats + confirmedSeats).isEqualTo(10);
    }

    @Test
    void twoUsersRequestingLastSeatOnlyOneSucceeds() throws Exception {
        String organizerToken = TestDataHelper.registerAndLogin(
                mockMvc, objectMapper, "Org Last", "orglast@test.com", Role.ORGANIZER);
        long eventId = TestDataHelper.createEvent(mockMvc, objectMapper, organizerToken, "Single Seat Event", 1);

        String userA = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "User A", "ua@test.com", Role.USER);
        String userB = TestDataHelper.registerAndLogin(mockMvc, objectMapper, "User B", "ub@test.com", Role.USER);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        byte[] payload = objectMapper.writeValueAsBytes(new CreateHoldRequest(1));

        Callable<Integer> taskA = () -> {
            start.await();
            return mockMvc.perform(post("/api/events/{eventId}/holds", eventId)
                    .header("Authorization", "Bearer " + userA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payload)).andReturn().getResponse().getStatus();
        };
        Callable<Integer> taskB = () -> {
            start.await();
            return mockMvc.perform(post("/api/events/{eventId}/holds", eventId)
                    .header("Authorization", "Bearer " + userB)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payload)).andReturn().getResponse().getStatus();
        };

        Future<Integer> fa = pool.submit(taskA);
        Future<Integer> fb = pool.submit(taskB);
        start.countDown();

        List<Integer> statuses = List.of(fa.get(15, TimeUnit.SECONDS), fb.get(15, TimeUnit.SECONDS));
        pool.shutdown();

        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        EventInventory inv = inventoryRepository.findByEventId(eventId).orElseThrow();
        assertThat(inv.getAvailableSeats()).isZero();
    }
}
