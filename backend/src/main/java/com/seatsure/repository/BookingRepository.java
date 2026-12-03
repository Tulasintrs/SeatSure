package com.seatsure.repository;

import com.seatsure.entity.Booking;
import com.seatsure.entity.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("SELECT b FROM Booking b JOIN FETCH b.event JOIN FETCH b.hold JOIN FETCH b.user WHERE b.id = :id")
    Optional<Booking> findByIdWithDetails(@Param("id") Long id);

    @Query("SELECT b FROM Booking b JOIN FETCH b.event JOIN FETCH b.hold WHERE b.user.id = :userId ORDER BY b.bookedAt DESC")
    List<Booking> findByUserIdWithDetailsOrderByBookedAtDesc(@Param("userId") Long userId);

    @Query("SELECT b FROM Booking b JOIN FETCH b.event JOIN FETCH b.hold JOIN FETCH b.user WHERE b.event.organizer.id = :organizerId ORDER BY b.bookedAt DESC")
    List<Booking> findRecentByOrganizerId(@Param("organizerId") Long organizerId);

    Optional<Booking> findByIdempotencyKey(String idempotencyKey);

    @Query("SELECT b FROM Booking b JOIN FETCH b.event JOIN FETCH b.hold JOIN FETCH b.user WHERE b.idempotencyKey = :key")
    Optional<Booking> findByIdempotencyKeyWithDetails(@Param("key") String key);

    Optional<Booking> findByHoldId(Long holdId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Booking b
        SET b.status = com.seatsure.entity.BookingStatus.CANCELLED,
            b.cancelledAt = :now,
            b.cancellationReason = :reason,
            b.updatedAt = :now
        WHERE b.id = :bookingId
          AND b.user.id = :userId
          AND b.status = com.seatsure.entity.BookingStatus.CONFIRMED
        """)
    int cancelConfirmedBookingByOwner(@Param("bookingId") Long bookingId,
                                      @Param("userId") Long userId,
                                      @Param("reason") String reason,
                                      @Param("now") Instant now);

    @Query("SELECT COALESCE(SUM(b.seatsCount), 0) FROM Booking b WHERE b.event.id = :eventId AND b.status = :status")
    Integer sumSeatsByEventIdAndStatus(@Param("eventId") Long eventId, @Param("status") BookingStatus status);

    @Query("SELECT COALESCE(SUM(b.seatsCount), 0) FROM Booking b WHERE b.event.organizer.id = :organizerId AND b.status = :status")
    Long sumSeatsByOrganizerIdAndStatus(@Param("organizerId") Long organizerId, @Param("status") BookingStatus status);

    long countByUserIdAndStatus(Long userId, BookingStatus status);

    long countByUserId(Long userId);
}
