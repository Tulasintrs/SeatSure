package com.seatsure.repository;

import com.seatsure.entity.Event;
import com.seatsure.entity.EventStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {

    Page<Event> findByOrganizerIdOrderByCreatedAtDesc(Long organizerId, Pageable pageable);

    List<Event> findByOrganizerIdOrderByEventDateAsc(Long organizerId);

    @Query("SELECT e FROM Event e JOIN FETCH e.organizer WHERE e.id = :id")
    Optional<Event> findByIdWithOrganizer(@Param("id") Long id);

    List<Event> findByStatusInOrderByEventDateAsc(List<EventStatus> statuses);

    long countByOrganizerId(Long organizerId);
}
