package com.seatsure.config;

import com.seatsure.entity.*;
import com.seatsure.repository.EventInventoryRepository;
import com.seatsure.repository.EventRepository;
import com.seatsure.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;

@Component
@Profile("!test")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final EventInventoryRepository inventoryRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository,
                      EventRepository eventRepository,
                      EventInventoryRepository inventoryRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.inventoryRepository = inventoryRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        User organizer = new User();
        organizer.setFullName("SeatSure Live Events");
        organizer.setEmail("organizer@seatsure.app");
        organizer.setPhone("+1-555-0190");
        organizer.setPasswordHash(passwordEncoder.encode("Organizer@123"));
        organizer.setRole(Role.ORGANIZER);
        organizer = userRepository.save(organizer);

        User demoUser = new User();
        demoUser.setFullName("Alex Rivera");
        demoUser.setEmail("user@seatsure.app");
        demoUser.setPhone("+1-555-0142");
        demoUser.setPasswordHash(passwordEncoder.encode("User@1234"));
        demoUser.setRole(Role.USER);
        userRepository.save(demoUser);

        Instant now = Instant.now();

        seedEvent(organizer, "Cloud & AI Engineering Summit 2027",
                "Two days of deep-dive sessions on distributed Java systems, high-concurrency databases, AI gateways, and cloud-native architecture.",
                EventCategory.TECHNOLOGY, "Moscone West Convention Center", "San Francisco, CA",
                LocalDate.now().plusDays(18), LocalTime.of(9, 30), 120,
                "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
                now.minus(5, ChronoUnit.DAYS), now.plus(17, ChronoUnit.DAYS),
                "Free cancellation up to 24 hours before event start.");

        seedEvent(organizer, "Midnight Symphony & Indie Orchestra",
                "An intimate candlelit concert blending contemporary indie arrangements with a 40-piece live symphony orchestra.",
                EventCategory.CONCERTS, "Symphony Hall", "Boston, MA",
                LocalDate.now().plusDays(12), LocalTime.of(19, 30), 60,
                "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80",
                now.minus(3, ChronoUnit.DAYS), now.plus(11, ChronoUnit.DAYS),
                "Free cancellation up to 48 hours before doors open.");

        seedEvent(organizer, "Full-Stack Spring Boot & React Bootcamp",
                "Hands-on intensive workshop covering atomic SQL concurrency, JWT security, Flyway migrations, and modern Tailwind UI.",
                EventCategory.WORKSHOPS, "Founders Hub Auditorium", "Austin, TX",
                LocalDate.now().plusDays(9), LocalTime.of(10, 0), 30,
                "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80",
                now.minus(2, ChronoUnit.DAYS), now.plus(8, ChronoUnit.DAYS),
                "Full seat release permitted up to 12 hours prior to workshop.");

        seedEvent(organizer, "Premier City Marathon & Track Finals",
                "Watch elite national track athletes compete under stadium floodlights with reserved grandstand seating.",
                EventCategory.SPORTS, "Metro Olympic Arena", "Chicago, IL",
                LocalDate.now().plusDays(24), LocalTime.of(17, 0), 200,
                "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80",
                now.minus(4, ChronoUnit.DAYS), now.plus(23, ChronoUnit.DAYS),
                "Cancellations allowed up to 24 hours before race start.");

        seedEvent(organizer, "Future of Design & UX Leadership Forum",
                "Interactive keynote panels on design systems, accessibility at scale, and human-centered AI interfaces.",
                EventCategory.EDUCATION, "Pier 27 Pavilion", "Seattle, WA",
                LocalDate.now().plusDays(15), LocalTime.of(11, 0), 45,
                "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80",
                now.minus(1, ChronoUnit.DAYS), now.plus(14, ChronoUnit.DAYS),
                "Free cancellation up to 24 hours before event start.");

        seedEvent(organizer, "Global Lantern & Cultural Arts Festival",
                "Celebrate culinary crafts, traditional folk ensembles, and contemporary light installations in an evening showcase.",
                EventCategory.CULTURAL_EVENTS, "Botanical Garden Amphitheater", "Portland, OR",
                LocalDate.now().plusDays(20), LocalTime.of(18, 0), 80,
                "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80",
                now.minus(2, ChronoUnit.DAYS), now.plus(19, ChronoUnit.DAYS),
                "Cancellations allowed up to 24 hours before event start.");

        log.info("Seeded initial SeatSure demo organizer, demo user, and 6 sample events.");
    }

    private void seedEvent(User organizer, String name, String description, EventCategory category,
                           String venue, String location, LocalDate date, LocalTime time, int capacity,
                           String bannerUrl, Instant openAt, Instant closeAt, String policy) {
        Event event = new Event();
        event.setOrganizer(organizer);
        event.setName(name);
        event.setDescription(description);
        event.setCategory(category);
        event.setVenue(venue);
        event.setLocation(location);
        event.setEventDate(date);
        event.setEventTime(time);
        event.setTotalCapacity(capacity);
        event.setBannerUrl(bannerUrl);
        event.setBookingOpenAt(openAt);
        event.setBookingCloseAt(closeAt);
        event.setCancellationPolicy(policy);
        event.setCancellationAllowed(true);
        event.setCancellationCutoffHours(24);
        event.setStatus(EventStatus.OPEN);
        Event saved = eventRepository.save(event);

        EventInventory inventory = new EventInventory();
        inventory.setEvent(saved);
        inventory.setCapacity(capacity);
        inventory.setAvailableSeats(capacity);
        inventoryRepository.save(inventory);
    }
}
