# SeatSure MySQL Database Schema

Managed via Flyway migrations in `backend/src/main/resources/db/migration/V1__init_schema.sql`.

## Tables Overview

1. **`users`**
   - Stores registered `USER` and `ORGANIZER` accounts with BCrypt password hashes and unique `email`.
2. **`events`**
   - Stores event metadata, organizer foreign key (`organizer_id -> users.id`), booking open/close window, cancellation policy, `cancellation_allowed`, `cancellation_cutoff_hours`, and `status`.
3. **`event_inventory`**
   - One-to-one with `events` (`uq_inventory_event`).
   - Enforces `CHECK (capacity > 0)`, `CHECK (available_seats >= 0)`, `CHECK (available_seats <= capacity)`.
   - All seat holds decrement `available_seats` via atomic conditional `UPDATE ... WHERE event_id = :eventId AND available_seats >= :requestedSeats`.
4. **`holds`**
   - Stores temporary 2-minute seat reservations (`ACTIVE`, `CONFIRMED`, `EXPIRED`, `CANCELLED`).
   - Transitions out of `ACTIVE` use atomic conditional `UPDATE holds SET status = ... WHERE id = :holdId AND status = 'ACTIVE'` so concurrent expiry/cancel/confirm operations cannot release inventory more than once.
5. **`bookings`**
   - References `holds(id)` (`uq_bookings_hold`) and stores `idempotency_key` (`uq_bookings_idempotency_key`), unique `booking_reference`, `seats_count`, and `status` (`CONFIRMED`, `CANCELLED`).
6. **`idempotency_records`**
   - Enforces `UNIQUE (idempotency_key)` to guarantee concurrent duplicate confirmation retries return the single created booking.
7. **`password_reset_tokens`**
   - Stores time-limited single-use reset tokens referencing `users(id)`.
8. **`analytics_events`**
   - Persists product analytics (`ACCOUNT_CREATED`, `USER_SIGNED_IN`, `PROFILE_UPDATED`, `PASSWORD_UPDATED`, `HOLD_CREATED`, `HOLD_EXPIRED`, `HOLD_CANCELLED`, `BOOKING_CONFIRMED`, `BOOKING_CANCELLED`).
9. **`booking_history`**
   - Audit log of user hold and booking lifecycle actions.

## Core Inventory Invariant

For every event:
`event_inventory.available_seats + SUM(ACTIVE holds.seats_count) + SUM(CONFIRMED bookings.seats_count) = event_inventory.capacity`
