package com.seatsure.repository;

import com.seatsure.entity.BookingHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingHistoryRepository extends JpaRepository<BookingHistory, Long> {
    List<BookingHistory> findTop30ByUserIdOrderByCreatedAtDesc(Long userId);
    List<BookingHistory> findTop50ByEventIdOrderByCreatedAtDesc(Long eventId);
}
