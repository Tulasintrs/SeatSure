# SeatSure – Smart Event Booking and Seat Management System

**SeatSure** is a full-stack, concurrency-safe event reservation and seat inventory management platform built with **React + Tailwind CSS**, **Java 21 + Spring Boot 3**, **MySQL 8.0**, **Flyway**, and **Spring Security + JWT**.

It is engineered to prevent overselling under simultaneous booking spikes while supporting 2-minute temporary seat holds, automatic expiration recovery, idempotent booking confirmations, role-based access control, AI Gateway event recommendations, and database-persisted product analytics.

---

## Key Features & Mandatory Guarantees

- **G1 — Zero Overselling Under Concurrency**:
  Uses atomic conditional SQL updates (`UPDATE event_inventory SET available_seats = available_seats - :requestedSeats WHERE event_id = :eventId AND available_seats >= :requestedSeats`) inside database transactions.
- **G2 — Automatic & Lazy Hold Expiration**:
  2-minute holds expire automatically via a Spring `@Scheduled` background worker and lazy expiration checks on availability/hold reads, releasing seats exactly once via atomic state transitions (`WHERE status = 'ACTIVE'`).
- **G3 — Idempotent Booking Confirmation**:
  Confirmation requests require an `Idempotency-Key` header stored with a `UNIQUE` constraint in MySQL (`idempotency_records` and `bookings`), ensuring retries or simultaneous clicks return the exact same booking without double-booking.
- **G4 — Strict Ownership & Role Security**:
  BCrypt password hashing, stateless JWT authentication, and server-side ownership checks prevent users from viewing, confirming, or cancelling another user's holds or bookings.
- **AI Event Concierge (AI Gateway)**:
  Event seekers can describe their interests, categories, location, and party size on `POST /api/recommendations`. When `AI_GATEWAY_API_KEY` is configured, SeatSure queries the AI Gateway against live MySQL inventory; otherwise, it transparently falls back to deterministic catalog matching.
- **Product Analytics**:
  Tracks `ACCOUNT_CREATED`, `USER_SIGNED_IN`, `PROFILE_UPDATED`, `PASSWORD_UPDATED`, `HOLD_CREATED`, `HOLD_EXPIRED`, `HOLD_CANCELLED`, `BOOKING_CONFIRMED`, and `BOOKING_CANCELLED` in MySQL (`analytics_events`).

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Axios, React Router v7, Recharts, Lucide Icons
- **Backend**: Java 21, Spring Boot 3.3.2, Spring Security, Spring Data JPA, Spring Validation, JJWT 0.12.6
- **Database & Migrations**: MySQL 8.0, Flyway
- **Build Tools**: Maven (with Maven Wrapper `mvnw` / `mvnw.cmd`), npm

---

## Project Structure

```text
snovasys_project/
├── backend/
│   ├── src/main/java/com/seatsure/
│   │   ├── config/        (SecurityConfig, RestClientConfig, DataSeeder)
│   │   ├── controller/    (Auth, User, Event, Hold, Booking, Dashboard, Analytics, Recommendation, Health)
│   │   ├── dto/           (request/*, response/*)
│   │   ├── entity/        (User, Event, EventInventory, SeatHold, Booking, IdempotencyRecord, etc.)
│   │   ├── exception/     (GlobalExceptionHandler + typed exceptions)
│   │   ├── repository/    (JPA repositories + atomic conditional queries)
│   │   ├── scheduler/     (HoldExpirationScheduler)
│   │   ├── security/      (JwtTokenProvider, JwtAuthenticationFilter, SecurityUtils)
│   │   └── service/       (Transactional business logic)
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   ├── application-prod.properties
│   │   └── db/migration/V1__init_schema.sql
│   ├── src/test/java/com/seatsure/
│   │   ├── ConcurrencyBookingIntegrationTest.java
│   │   ├── HoldExpirationIntegrationTest.java
│   │   ├── IdempotentConfirmationIntegrationTest.java
│   │   ├── SecurityAndOwnershipIntegrationTest.java
│   │   └── CancellationAndReconciliationTest.java
│   ├── Dockerfile
│   ├── .env.example
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── docs/
│   ├── API_DOCUMENTATION.md
│   └── DATABASE_SCHEMA.md
├── PROMPTS.md
└── README.md
```

---

## Setup & Installation

### 1. Prerequisites
- Java 21 (JDK)
- MySQL Server 8.0+ running locally on port `3306`
- Node.js 20+ and npm

### 2. MySQL Configuration
Ensure MySQL is running. Flyway will automatically create tables on startup when `createDatabaseIfNotExist=true` is in the JDBC URL:
```sql
CREATE DATABASE IF NOT EXISTS seatsure;
CREATE DATABASE IF NOT EXISTS seatsure_test;
```

### 3. Backend Setup & Run
1. Copy `backend/.env.example` values into your environment (or pass via shell):
   - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
   - `JWT_SECRET` (32+ characters)
   - `CORS_ALLOWED_ORIGINS=http://localhost:5173`
   - Optional: `AI_GATEWAY_URL`, `AI_GATEWAY_API_KEY`, `AI_GATEWAY_MODEL`
2. Start the Spring Boot server:
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run
   ```
   Backend runs on `http://localhost:8080`. On first boot (non-test profile), `DataSeeder` creates initial sample events and demo accounts if `users` is empty:
   - Organizer: `organizer@seatsure.app` / `Organizer@123`
   - Attendee: `user@seatsure.app` / `User@1234`

### 4. Frontend Setup & Run
1. Configure `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_BASE_URL=http://localhost:8080/api
   ```
2. Install dependencies & run dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Frontend runs on `http://localhost:5173`.

---

## Automated Testing (MySQL Integration & Concurrency Tests)

Run the backend test suite (including the 25-thread concurrency test against capacity 10, hold expiration, idempotent confirmation, ownership security, and cancellation reconciliation):

```powershell
cd backend
.\mvnw.cmd test
```

Build frontend production bundle:
```bash
cd frontend
npm run build
```

---

## Deployment Guide

### Database (Managed MySQL)
Provision a persistent managed MySQL 8.0 instance (e.g., Railway MySQL, PlanetScale/RDS/Aiven) and note the JDBC connection string, username, and password.

### Backend (Render / Docker)
- Deploy `backend/` using `backend/Dockerfile` or Maven build (`mvn clean package -DskipTests`).
- Set environment variables:
  - `SPRING_PROFILES_ACTIVE=prod`
  - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
  - `JWT_SECRET` (strong random 32+ char secret)
  - `CORS_ALLOWED_ORIGINS=https://your-vercel-app.vercel.app`
  - `AI_GATEWAY_URL`, `AI_GATEWAY_API_KEY`, `AI_GATEWAY_MODEL` (optional)
- Health check endpoint: `/api/health`.

### Frontend (Vercel)
- Set root directory to `frontend/`.
- `frontend/vercel.json` handles SPA client-side routing rewrites.
- Set `VITE_API_BASE_URL=https://your-backend-host/api`.

---

## Documentation
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [AI Prompt & Correction Log](PROMPTS.md)
