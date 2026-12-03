-- SeatSure Database Schema (MySQL 8.0+)
-- All timestamps are stored in UTC.

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(30) NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_role CHECK (role IN ('USER', 'ORGANIZER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    organizer_id BIGINT NOT NULL,
    name VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(40) NOT NULL,
    venue VARCHAR(200) NOT NULL,
    location VARCHAR(255) NULL,
    event_date DATE NOT NULL,
    event_time TIME NOT NULL,
    total_capacity INT NOT NULL,
    banner_url VARCHAR(500) NULL,
    booking_open_at TIMESTAMP NOT NULL,
    booking_close_at TIMESTAMP NOT NULL,
    cancellation_policy TEXT NOT NULL,
    cancellation_allowed BOOLEAN NOT NULL DEFAULT TRUE,
    cancellation_cutoff_hours INT NOT NULL DEFAULT 24,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_events_organizer FOREIGN KEY (organizer_id) REFERENCES users (id),
    CONSTRAINT chk_events_capacity CHECK (total_capacity > 0),
    CONSTRAINT chk_events_category CHECK (category IN (
        'CONCERTS', 'WORKSHOPS', 'TECHNOLOGY', 'SPORTS', 'EDUCATION', 'CULTURAL_EVENTS', 'OTHER_EVENTS'
    )),
    CONSTRAINT chk_events_status CHECK (status IN (
        'UPCOMING', 'OPEN', 'FULL', 'CLOSED', 'COMPLETED', 'CANCELLED'
    ))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_events_organizer ON events (organizer_id);
CREATE INDEX idx_events_category ON events (category);
CREATE INDEX idx_events_date ON events (event_date);
CREATE INDEX idx_events_status ON events (status);

CREATE TABLE event_inventory (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_id BIGINT NOT NULL,
    capacity INT NOT NULL,
    available_seats INT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_inventory_event UNIQUE (event_id),
    CONSTRAINT fk_inventory_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE,
    CONSTRAINT chk_inventory_capacity CHECK (capacity > 0),
    CONSTRAINT chk_inventory_available_nonneg CHECK (available_seats >= 0),
    CONSTRAINT chk_inventory_available_le_cap CHECK (available_seats <= capacity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE holds (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    hold_reference VARCHAR(40) NOT NULL,
    event_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    seats_count INT NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    released_at TIMESTAMP NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_holds_reference UNIQUE (hold_reference),
    CONSTRAINT fk_holds_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE,
    CONSTRAINT fk_holds_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_holds_seats CHECK (seats_count > 0),
    CONSTRAINT chk_holds_status CHECK (status IN ('ACTIVE', 'CONFIRMED', 'EXPIRED', 'CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_holds_event_status ON holds (event_id, status);
CREATE INDEX idx_holds_user_status ON holds (user_id, status);
CREATE INDEX idx_holds_status_expires ON holds (status, expires_at);

CREATE TABLE bookings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    booking_reference VARCHAR(40) NOT NULL,
    event_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    hold_id BIGINT NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    seats_count INT NOT NULL,
    status VARCHAR(20) NOT NULL,
    booked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cancelled_at TIMESTAMP NULL,
    cancellation_reason VARCHAR(255) NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_bookings_reference UNIQUE (booking_reference),
    CONSTRAINT uq_bookings_hold UNIQUE (hold_id),
    CONSTRAINT uq_bookings_idempotency_key UNIQUE (idempotency_key),
    CONSTRAINT fk_bookings_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE,
    CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_bookings_hold FOREIGN KEY (hold_id) REFERENCES holds (id) ON DELETE CASCADE,
    CONSTRAINT chk_bookings_seats CHECK (seats_count > 0),
    CONSTRAINT chk_bookings_status CHECK (status IN ('CONFIRMED', 'CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_bookings_user_status ON bookings (user_id, status);
CREATE INDEX idx_bookings_event_status ON bookings (event_id, status);

CREATE TABLE idempotency_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    idempotency_key VARCHAR(128) NOT NULL,
    user_id BIGINT NOT NULL,
    hold_id BIGINT NOT NULL,
    booking_id BIGINT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_idempotency_key UNIQUE (idempotency_key),
    CONSTRAINT fk_idempotency_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_idempotency_hold FOREIGN KEY (hold_id) REFERENCES holds (id) ON DELETE CASCADE,
    CONSTRAINT fk_idempotency_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE SET NULL,
    CONSTRAINT chk_idempotency_status CHECK (status IN ('IN_PROGRESS', 'COMPLETED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE password_reset_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token VARCHAR(128) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_reset_token UNIQUE (token),
    CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE analytics_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_type VARCHAR(60) NOT NULL,
    user_id BIGINT NULL,
    user_role VARCHAR(20) NULL,
    metadata_json TEXT NULL,
    ip_address VARCHAR(64) NULL,
    user_agent VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_analytics_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_analytics_type_created ON analytics_events (event_type, created_at);
CREATE INDEX idx_analytics_user_created ON analytics_events (user_id, created_at);

CREATE TABLE booking_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    event_id BIGINT NOT NULL,
    hold_id BIGINT NULL,
    booking_id BIGINT NULL,
    action VARCHAR(40) NOT NULL,
    seats_count INT NOT NULL,
    details VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_history_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_history_user_created ON booking_history (user_id, created_at);
CREATE INDEX idx_history_event_created ON booking_history (event_id, created_at);
