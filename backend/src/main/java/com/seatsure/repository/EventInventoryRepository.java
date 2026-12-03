package com.seatsure.repository;

import com.seatsure.entity.EventInventory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface EventInventoryRepository extends JpaRepository<EventInventory, Long> {

    Optional<EventInventory> findByEventId(Long eventId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE EventInventory ei
        SET ei.availableSeats = ei.availableSeats - :requestedSeats,
            ei.updatedAt = :now
        WHERE ei.event.id = :eventId
          AND ei.availableSeats >= :requestedSeats
        """)
    int decrementAvailableSeats(@Param("eventId") Long eventId,
                                @Param("requestedSeats") int requestedSeats,
                                @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE EventInventory ei
        SET ei.availableSeats = ei.availableSeats + :seats,
            ei.updatedAt = :now
        WHERE ei.event.id = :eventId
          AND (ei.availableSeats + :seats) <= ei.capacity
        """)
    int incrementAvailableSeats(@Param("eventId") Long eventId,
                                @Param("seats") int seats,
                                @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE EventInventory ei
        SET ei.capacity = :newCapacity,
            ei.availableSeats = ei.availableSeats + :delta,
            ei.updatedAt = :now
        WHERE ei.event.id = :eventId
          AND (ei.availableSeats + :delta) >= 0
        """)
    int adjustCapacity(@Param("eventId") Long eventId,
                       @Param("newCapacity") int newCapacity,
                       @Param("delta") int delta,
                       @Param("now") Instant now);
}
