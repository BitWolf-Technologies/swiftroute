# SwiftRoute implementation roadmap

## Architecture

npm workspace monorepo: Next.js App Router (`apps/web`), modular Express TypeScript REST/Socket.IO server (`apps/api`), shared Zod contracts (`packages/contracts`), Flutter Material 3 customer/driver client (`apps/mobile`). MongoDB replica set locally and MongoDB Atlas in deployment. Next.js deploys to Vercel, API to Render, Flutter Web to static hosting. No real GPS, messaging, payments, or map credentials. A schematic fictional city map is rendered locally.

## Data and relationships

All business documents carry a `workspaceId`; every request is scoped to the authenticated workspace. Workspace has an expiry; sessions are revocable and expire independently. User -> Customer or Driver; Driver -> Vehicle. Delivery -> Customer, pickup/destination embedded Address snapshots, assigned Driver. DeliveryAssignment, DeliveryStatusHistory, DriverLocation, ProofOfDelivery, Notification and AuditLog reference their owning objects. Unique workspace/email, workspace/tracking number, delivery/history sequence and delivery/proof indexes; compound workspace/status/date and workspace/driver indexes. Integer USD cents for fees. Versioned migrations build indexes. Transactions keep lifecycle, assignment, history, audit and notification writes atomic.

## Roles and permissions

- Customer: create requests, list/track own deliveries, cancel own requested/assigned delivery, read own notifications and profile.
- Driver: availability, only assigned deliveries, accept/reject, pickup/transit/fail/complete with fictional proof, history and notifications.
- Administrator: workspace dashboard, delivery/customer/driver lists, manual assignment/reassignment, cancellation/retry, reports and audit history.
- Demo role switching is restricted to the isolated visitor workspace and predefined seeded principals. No production configuration endpoints.

## Navigation

- `/`: operations dashboard / public demo entry.
- `/deliveries`: searchable, status-filtered, sortable paginated delivery management and detail panel.
- `/tracking`: live fictional map and timeline.
- `/drivers`, `/customers`: searchable paginated directories and availability.
- `/reports`: database-derived charts and downloadable CSV.
- `/audit`: permanent activity history (until explicit workspace reset/expiry).
- `/customer`: customer home, create delivery, history and tracking.
- `/driver`: driver availability, assignments, navigation instructions, lifecycle and proof.
- `/notifications`, `/settings`: notification centre, profile, theme and safe reset.
- Flutter: onboarding/demo login, role home, delivery creation/detail, tracking, notifications, profile.

## API

`GET /health`; `POST /api/demo`, `/api/auth/login`, `/api/auth/logout`, `/api/demo/switch`, `/api/demo/reset`; `GET /api/auth/me`; `PATCH /api/profile`; `GET /api/dashboard`; `GET/POST /api/deliveries`; `GET /api/deliveries/:id`; `POST /api/deliveries/:id/assign`, `/transition`, `/tracking`; `GET /api/drivers`, `/api/customers`, `/api/audit`, `/api/notifications`; `PATCH /api/drivers/:id/availability`; `POST /api/notifications/read`; `GET /api/reports.csv`. Socket authentication uses server-verified session and user rooms; reconnect refetches authoritative state.

## Milestones

1. [x] Foundation: workspace, contracts, environment, architecture.
2. [x] Persistence: schemas/indexes/migrations, deterministic realistic seeds (20 drivers, 100 customers, 240 deliveries).
3. [x] Backend: authentication/isolation, authorization, transactional lifecycle, GPS simulation, notifications, analytics.
4. [x] Web: polished responsive dashboard, role interfaces, management, tracking and settings.
5. [x] Flutter: customer and driver flows using shared REST API, secure storage, realtime reconnect.
6. [x] QA: unit, integration, authorization/integrity, browser full lifecycle and reconnect, lint/type/build, Flutter checks if SDK available.
7. [x] Delivery: README, walkthrough, deployment/backup/recovery, CI, limitations and evidence.

## Acceptance and verification

Verify customer request -> administrator assignment -> assigned driver acceptance -> pickup -> transit -> persisted simulated GPS -> proof -> dashboard update. Test forbidden role/cross-workspace access, invalid transitions, concurrent assignment, payload validation, session revocation, reset isolation and socket room filtering. Browser tests cover desktop/mobile, forms, workflow and network reconnection. Native build/test results must be recorded honestly; unavailable SDKs or credentials are external deployment prerequisites, not passing checks.
