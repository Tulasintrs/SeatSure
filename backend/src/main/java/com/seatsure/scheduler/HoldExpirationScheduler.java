package com.seatsure.scheduler;

import com.seatsure.service.HoldExpirationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class HoldExpirationScheduler {

    private static final Logger log = LoggerFactory.getLogger(HoldExpirationScheduler.class);

    private final HoldExpirationService holdExpirationService;

    public HoldExpirationScheduler(HoldExpirationService holdExpirationService) {
        this.holdExpirationService = holdExpirationService;
    }

    @Scheduled(fixedDelay = 10000)
    public void releaseExpiredHolds() {
        try {
            holdExpirationService.expireAllDueHolds();
        } catch (Exception ex) {
            log.error("Error in scheduled hold expiration task: {}", ex.getMessage(), ex);
        }
    }
}
