package com.seatsure.repository;

import com.seatsure.entity.HoldStatus;
import com.seatsure.entity.SeatHold;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface SeatHoldRepository extends JpaRepository<SeatHold, Long> {

    @Query("SELECT h FROM SeatHold h JOIN FETCH h.event JOIN FETCH h.user WHERE h.id = :id")
    Optional<SeatHold> findByIdWithEventAndUser(@Param("id") Long id);

    @Query("SELECT h FROM SeatHold h JOIN FETCH h.event WHERE h.user.id = :userId ORDER BY h.createdAt DESC")
    List<SeatHold> findByUserIdWithEventOrderByCreatedAtDesc(@Param("userId") Long userId);

    @Query("SELECT h.id FROM SeatHold h WHERE h.status = com.seatsure.entity.HoldStatus.ACTIVE AND h.expiresAt <= :now")
    List<Long> findExpiredActiveHoldIds(@Param("now") Instant now);

    @Query("SELECT h.id FROM SeatHold h WHERE h.event.id = :eventId AND h.status = com.seatsure.entity.HoldStatus.ACTIVE AND h.expiresAt <= :now")
    List<Long> findExpiredActiveHoldIdsByEvent(@Param("eventId") Long eventId, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE SeatHold h
        SET h.status = com.seatsure.entity.HoldStatus.EXPIRED,
            h.releasedAt = :now,
            h.updatedAt = :now
        WHERE h.id = :holdId
          AND h.status = com.seatsure.entity.HoldStatus.ACTIVE
          AND h.expiresAt <= :now
        """)
    int markHoldExpiredIfDue(@Param("holdId") Long holdId, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE SeatHold h
        SET h.status = com.seatsure.entity.HoldStatus.CANCELLED,
            h.releasedAt = :now,
            h.updatedAt = :now
        WHERE h.id = :holdId
          AND h.user.id = :userId
          AND h.status = com.seatsure.entity.HoldStatus.ACTIVE
          AND h.expiresAt > :now
        """)
    int cancelActiveHoldByOwner(@Param("holdId") Long holdId,
                                @Param("userId") Long userId,
                                @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE SeatHold h
        SET h.status = com.seatsure.entity.HoldStatus.CONFIRMED,
            h.updatedAt = :now
        WHERE h.id = :holdId
          AND h.user.id = :userId
          AND h.status = com.seatsure.entity.HoldStatus.ACTIVE
          AND h.expiresAt > :now
        """)
    int confirmActiveHoldByOwner(@Param("holdId") Long holdId,
                                 @Param("userId") Long userId,
                                 @Param("now") Instant now);

    @Query("SELECT COALESCE(SUM(h.seatsCount), 0) FROM SeatHold h WHERE h.event.id = :eventId AND h.status = :status")
    Integer sumSeatsByEventIdAndStatus(@Param("eventId") Long eventId, @Param("status") HoldStatus status);

    @Query("SELECT COALESCE(SUM(h.seatsCount), 0) FROM SeatHold h WHERE h.event.organizer.id = :organizerId AND h.status = :status")
    Long sumSeatsByOrganizerIdAndStatus(@Param("organizerId") Long organizerId, @Param("status") HoldStatus status);

    long countByUserIdAndStatus(Long userId, HoldStatus status);
}
