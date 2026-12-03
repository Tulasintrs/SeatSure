package com.seatsure.repository;

import com.seatsure.entity.AnalyticsEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AnalyticsEventRepository extends JpaRepository<AnalyticsEvent, Long> {

    @Query("SELECT a.eventType, COUNT(a) FROM AnalyticsEvent a GROUP BY a.eventType")
    List<Object[]> countGroupedByEventType();

    List<AnalyticsEvent> findTop50ByOrderByCreatedAtDesc();

    List<AnalyticsEvent> findTop20ByUserIdOrderByCreatedAtDesc(Long userId);
}
