# SeatSure REST API Documentation

Base URL (Local): `http://localhost:8080/api`

All protected endpoints require:
```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 1. Health Check
- `GET /api/health` (Public)
  Returns `{ "status": "UP", "service": "seatsure-backend", "timestamp": "..." }`.

## 2. Authentication
- `POST /api/auth/register` (Public)
  Body: `{ fullName, email, phone?, password, confirmPassword, role: "USER" | "ORGANIZER", acceptedTerms: true }`
  Returns `201 Created` with `UserResponse`. Rejects duplicate email (`409 Conflict`) and mismatched/weak passwords (`400 Bad Request`).
- `POST /api/auth/login` (Public)
  Body: `{ email, password, rememberMe }`
  Returns `200 OK` with `{ token, tokenType: "Bearer", expiresInMs, user }`.
- `POST /api/auth/forgot-password` (Public)
  Body: `{ email }`
  Generates a 30-minute reset token in `password_reset_tokens` and honestly reports `emailServiceConfigured: false` when no SMTP provider is configured.
- `POST /api/auth/reset-password` (Public)
  Body: `{ token, newPassword, confirmPassword }`

## 3. User Profile
- `GET /api/users/me` (Authenticated)
- `PUT /api/users/me` (Authenticated)
  Body: `{ fullName, phone? }` — Persists changes in MySQL and records `PROFILE_UPDATED` in `analytics_events`.
- `PUT /api/users/me/password` (Authenticated)
  Body: `{ currentPassword, newPassword, confirmPassword }`

## 4. Events & Live Availability
- `GET /api/events` (Public)
  Query params: `query`, `category`, `date` (`YYYY-MM-DD`), `venue`, `sort` (`newest` | `availability` | `date`), `page`, `size`.
- `GET /api/events/{id}` (Public)
- `GET /api/events/{id}/availability` (Public)
  Runs lazy hold expiration for `{id}` first and returns live `totalCapacity`, `availableSeats`, `activeHoldsSeats`, `confirmedBookingsSeats`, `bookable`, `availabilityMessage`.
- `POST /api/events` (`ORGANIZER`)
- `PUT /api/events/{id}` (`ORGANIZER` owner only) — Atomically adjusts capacity only if `newCapacity >= held + confirmed`.
- `POST /api/events/{id}/close` (`ORGANIZER` owner only)
- `POST /api/events/{id}/cancel` (`ORGANIZER` owner only)
- `DELETE /api/events/{id}` (`ORGANIZER` owner only) — Only allowed when active holds = 0 and confirmed bookings = 0.

## 5. Temporary Seat Holds (2-Minute TTL)
- `POST /api/events/{eventId}/holds` (Authenticated)
  Body: `{ seatsCount }` (`1..20`)
  Returns `201 Created` with `HoldResponse` including `expiresAt`, `remainingSeconds`, `serverTime`. Returns `409 Conflict` (`INSUFFICIENT_SEATS`) if atomic MySQL decrement updates 0 rows.
- `GET /api/holds/my` (Authenticated)
- `GET /api/holds/{holdId}` (Authenticated owner only — `403` for other users)
- `DELETE /api/holds/{holdId}` (Authenticated owner only) — Cancels active hold and restores seats once.

## 6. Idempotent Bookings
- `POST /api/holds/{holdId}/confirm` (Authenticated owner only)
  Required Header: `Idempotency-Key: <UUID>`
  Returns `200 OK` with `BookingResponse`. Retrying with the same `Idempotency-Key` returns the existing booking without double-booking or re-decrementing inventory.
- `GET /api/bookings/my` (Authenticated)
- `GET /api/bookings/{bookingId}` (Authenticated owner only)
- `DELETE /api/bookings/{bookingId}` (Authenticated owner only)
  Body (optional): `{ reason }`
  Verifies cancellation policy & cutoff hours, updates booking to `CANCELLED`, and restores seats once.

## 7. Dashboards, AI Recommendations & Analytics
- `GET /api/dashboard/user` (`USER`)
- `GET /api/organizer/dashboard` (`ORGANIZER`)
- `POST /api/recommendations` (Public / Authenticated)
  Body: `{ interests, preferredCategories?, preferredLocation?, partySize? }`
  Calls configured AI Gateway (`AI_GATEWAY_URL`, `AI_GATEWAY_API_KEY`) against live MySQL inventory, or transparently returns `aiPowered: false` with deterministic catalog matches when no API key is configured.
- `POST /api/analytics/track` (Public / Authenticated)
- `GET /api/analytics/summary` (`ORGANIZER`)
- `GET /api/analytics/me` (Authenticated)
