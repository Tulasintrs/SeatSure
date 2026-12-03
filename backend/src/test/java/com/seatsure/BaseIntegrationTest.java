package com.seatsure;

import com.seatsure.repository.*;
import com.seatsure.service.HoldExpirationService;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class BaseIntegrationTest {

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected EventRepository eventRepository;

    @Autowired
    protected EventInventoryRepository inventoryRepository;

    @Autowired
    protected SeatHoldRepository seatHoldRepository;

    @Autowired
    protected BookingRepository bookingRepository;

    @Autowired
    protected IdempotencyRecordRepository idempotencyRecordRepository;

    @Autowired
    protected AnalyticsEventRepository analyticsEventRepository;

    @Autowired
    protected BookingHistoryRepository bookingHistoryRepository;

    @Autowired
    protected PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    protected HoldExpirationService holdExpirationService;

    @BeforeEach
    void cleanDatabase() {
        bookingHistoryRepository.deleteAll();
        analyticsEventRepository.deleteAll();
        idempotencyRecordRepository.deleteAll();
        bookingRepository.deleteAll();
        seatHoldRepository.deleteAll();
        inventoryRepository.deleteAll();
        eventRepository.deleteAll();
        passwordResetTokenRepository.deleteAll();
        userRepository.deleteAll();
    }
}
