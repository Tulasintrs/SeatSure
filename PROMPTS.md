# SeatSure AI Development & Iteration Log (`PROMPTS.md`)

> Note: No Git commit hashes are listed below because this repository has not yet been committed/pushed to a remote Git host. Per project integrity guidelines, commit links are omitted rather than fabricated.

---

## Interaction 1 — Full-Stack Architecture & Database Schema Design
- **Date**: 2026-12-03
- **Objective**: Design normalized MySQL 8.0 schema with Flyway migrations (`V1__init_schema.sql`), Java 21 + Spring Boot 3.3.2 backend, and React + Tailwind CSS frontend.
- **What was produced**:
  - 9 normalized MySQL tables (`users`, `events`, `event_inventory`, `holds`, `bookings`, `idempotency_records`, `password_reset_tokens`, `analytics_events`, `booking_history`) with `CHECK` constraints, `UNIQUE` constraints, and composite indexes.
- **Issue identified & corrected**:
  - Added `clearAutomatically = true, flushAutomatically = true` on all `@Modifying` JPQL repository updates (`EventInventoryRepository`, `SeatHoldRepository`, `BookingRepository`) so Hibernate's first-level cache never serves stale seat counts after atomic conditional SQL updates.

## Interaction 2 — Concurrency-Safe Holds, Expiry & Idempotent Confirmation
- **Date**: 2026-12-03
- **Objective**: Implement mandatory guarantees G1 (no oversell), G2 (automatic/lazy hold expiry), G3 (idempotent confirmation), and G4 (ownership/role authorization).
- **What was produced**:
  - `HoldService`, `HoldExpirationService`, `HoldExpirationScheduler`, and `BookingService`.
- **Issue identified & corrected**:
  - Calling a `@Transactional(propagation = REQUIRES_NEW)` method on `this` inside `HoldExpirationService` would bypass the Spring AOP proxy. Replaced self-invocation with an explicit `TransactionTemplate` configured with `PROPAGATION_REQUIRES_NEW` so every expired hold transitions `ACTIVE -> EXPIRED` and releases inventory in an isolated committed transaction.
  - Wrapped `BookingService.confirmHold` with a non-transactional `DataIntegrityViolationException` handler so simultaneous retries carrying the same `Idempotency-Key` safely return the committed booking rather than failing on a rolled-back persistence context.

## Interaction 3 — Frontend Scaffolding & Build Verification
- **Date**: 2026-12-03
- **Objective**: Build the responsive React + Tailwind CSS frontend (public landing, event discovery, event details with 02:00 hold countdown, user & organizer dashboards, My Bookings, profile, AI recommendations).
- **What was produced**:
  - Complete Vite + React + Tailwind application in `frontend/`.
- **Issue identified & corrected**:
  - Initial `npm install` failed with `ETARGET: No matching version found for @types/react-dom@^18.3.18`. Updated `frontend/package.json` to `@types/react-dom@^18.3.1` and `@types/react@^18.3.12`, after which `npm install` (197 packages) and `npm run build` succeeded cleanly.

## Interaction 4 — Backend Compilation & DataSeeder Fix
- **Date**: 2026-12-03
- **Objective**: Set up Maven Wrapper (`mvnw.cmd`) and compile all Java 21 + Spring Boot 3 source and test classes.
- **What was produced**:
  - Installed Maven Wrapper 3.3.2 / Maven 3.9.9 in `backend/.mvn/` and ran `mvnw.cmd test-compile`.
- **Issue identified & corrected**:
  - First compile failed with 5 syntax errors in `DataSeeder.java` (commas instead of semicolons between `seedEvent(...)` statements) and missing `JAVA_HOME`. Fixed the semicolons in `DataSeeder.java` and set `JAVA_HOME` to Eclipse Adoptium JDK 21; subsequent `mvnw.cmd test-compile` compiled all 84 main files and 7 test files with `BUILD SUCCESS`.

## Interaction 5 — AI Gateway Concierge & Product Analytics
- **Date**: 2026-12-03
- **Objective**: Add an in-app interest-based event recommendation engine using AI Gateway and database-persisted product analytics for registration, sign-in, and profile updates.
- **What was produced**:
  - `AiRecommendationService` + `RecommendationController` (`POST /api/recommendations`) and `AiRecommendationsPanel.jsx`.
  - `AnalyticsService` + `AnalyticsController` persisting `ACCOUNT_CREATED`, `USER_SIGNED_IN`, `PROFILE_UPDATED`, `PASSWORD_UPDATED`, and booking lifecycle events in MySQL `analytics_events`.
- **Design safeguard applied**:
  - Ensured `AiRecommendationService` never pretends to be AI-powered when `AI_GATEWAY_API_KEY` is unset; it honestly returns `aiPowered: false` and displays transparent live catalog matches until an API key is configured.
