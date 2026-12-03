# Architecture and API

## Data flow

```mermaid
flowchart LR
  W[Next.js administrator / customer / driver] -->|REST + secure cookie| A[Express API on Render]
  F[Flutter customer / driver] -->|REST + bearer session| A
  A -->|Mongoose / transactions| M[(MongoDB replica set / Atlas)]
  A -->|Socket.IO invalidation only| W
  A -->|Socket.IO invalidation only| F
  T[Simulated location provider] -->|persisted route positions| M
```

Web client state is managed by TanStack Query, form state by React Hook Form, and validation contracts by Zod. Recharts visualizes live database aggregations. Reusable Radix-based shadcn-style Button/Dialog components provide keyboard focus and accessible modal semantics. Layout tokens and Tailwind CSS provide consistent presentation. Flutter uses Riverpod, Dio and GoRouter without direct database access.

## Collections

| Collection            | Relationships and key constraints                                                                                                                     |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace             | Expiry and generation; generation prevents old sessions surviving reset                                                                               |
| User                  | workspace, role, optional Customer/Driver profile; unique workspace/email                                                                             |
| Session               | workspace/User, hashed random token, expiry; TTL index; no raw token stored                                                                           |
| Customer              | workspace, optional User; company/contact snapshots are fictional                                                                                     |
| Driver                | workspace, User, Vehicle, reserved active Delivery                                                                                                    |
| Vehicle               | workspace, fictional registration and capacity                                                                                                        |
| Address               | workspace/Customer saved addresses                                                                                                                    |
| Delivery              | workspace, Customer, optional Driver; embedded immutable address snapshots, integer feeCents, sequence and GPS state; unique workspace/trackingNumber |
| DeliveryAssignment    | workspace, Delivery, Driver, assigning User, outcome                                                                                                  |
| DeliveryStatusHistory | workspace, Delivery, actor, status, note; unique delivery/sequence                                                                                    |
| DriverLocation        | workspace, Delivery, Driver, route step, fictional coordinates, simulated source                                                                      |
| ProofOfDelivery       | workspace, unique Delivery, Driver, fictional recipient and confirmation code                                                                         |
| Notification          | workspace/User, optional Delivery, read timestamp; simulated=true                                                                                     |
| AuditLog              | workspace, actor, action/entity/detail; append-only through API                                                                                       |
| Migration             | unique numbered migration and appliedAt                                                                                                               |

Migration 001 creates collections/indexes; migration 002 backfills the atomic workspace request counter. Both record their numbered version and are idempotent, and automatically run at API startup. Future migrations must use increasing versions and explicit forward/backfill logic, with backups before destructive schema changes.

## Consistency

Creation, assignment and status transitions use replica-set transactions. The Driver's `activeDelivery` acts as a reservation acquired with a conditional atomic update (`online=true, activeDelivery=null`). Conflicting transactions retry and re-evaluate eligibility, preventing two active deliveries reserving one driver. Completed, cancelled, rejected and failed deliveries release their reservations. Status history, proof, audit and recipient notifications are committed with the lifecycle change. Server-computed fees ignore client-supplied monetary/status/workspace fields.

Valid progression is Requested → Assigned → Accepted → Picked Up → In Transit → Delivered. Cancellation, failure, rejection and reassignment are restricted by role and existing state. Terminal Delivered/Cancelled records cannot be progressed. Seeded historical records have an explicitly marked imported status event rather than fabricated complete historical timelines.

## Authentication and isolation

Sessions use 256-bit random tokens. The database stores only a SHA-256 digest combined with the server session secret. Passwords are bcrypt cost 12 hashes. Cookie credentials are HttpOnly; HTTPS deployments require Secure/SameSite=None. Bearer sessions support Flutter. Token expiry, workspace expiry and generation are checked on every authenticated REST call. Role switching revokes the current token and issues a fresh one.

Every business query includes authenticated `workspaceId`. Customer delivery queries additionally include the customer's profile ID; driver queries include the assigned driver's profile ID. Foreign record IDs return 404. Admin management endpoints require server-side admin checks. All visitor workspaces contain demo principals; switching is only enabled when `DEMO_ENABLED=true`.

## REST endpoints

| Method     | Endpoint                         | Access / purpose                                           |
| ---------- | -------------------------------- | ---------------------------------------------------------- |
| GET        | `/health`                        | Database readiness                                         |
| POST       | `/api/demo`                      | Create isolated seeded workspace and selected role session |
| POST       | `/api/auth/login`                | Email/password/workspace login                             |
| GET        | `/api/auth/me`                   | Current principal                                          |
| POST       | `/api/auth/logout`               | Revoke session                                             |
| POST       | `/api/demo/switch`               | Demo-only role/driver selection, same workspace            |
| POST       | `/api/demo/reset`                | Confirmation `RESET`, replace only current workspace       |
| PATCH      | `/api/profile`                   | Update own display name                                    |
| GET        | `/api/dashboard`                 | Admin; status, duration, on-time and fee aggregations      |
| GET / POST | `/api/deliveries`                | Scoped list / customer creation                            |
| GET        | `/api/deliveries/:id`            | Scoped detail, ordered history and proof                   |
| POST       | `/api/deliveries/:id/assign`     | Admin; `driverId`                                          |
| POST       | `/api/deliveries/:id/transition` | Role/state-authorized status, reason/proof                 |
| POST       | `/api/deliveries/:id/tracking`   | Assigned driver; start simulated movement                  |
| GET        | `/api/drivers`                   | Admin directory or driver's own profile                    |
| PATCH      | `/api/drivers/:id/availability`  | Admin or own driver; cannot go offline while reserved      |
| GET        | `/api/customers`                 | Admin directory                                            |
| GET        | `/api/audit`                     | Admin append-only event list                               |
| GET        | `/api/notifications`             | Current user's notifications only                          |
| POST       | `/api/notifications/read`        | Current user's unread updates                              |
| GET        | `/api/reports.csv`               | Admin workspace export, CSV formula neutralization         |

Lists support `page`, `limit` and literal `search`. Delivery lists support status/all/active and newest/oldest/fee sorting. Driver directories support `status=available`. Errors are JSON `{error, issues?}` with 400 validation, 401 invalid session, 403 role/origin, 404 inaccessible records, 409 lifecycle/conflict, 413 body limit and 429 rate limit responses.

## Synchronization and GPS

Socket.IO verifies a session before joining its workspace room. Events contain only an invalidation timestamp, so record contents never bypass REST authorization. Clients refetch their role-scoped data on connect/reconnect and every sync event; web detail views also poll every 10 seconds. Existing connections are revalidated every 15 seconds and disconnected after revocation/reset/expiry.

`LocationProvider` abstracts simulated coordinates. In Transit drivers can start a persisted `location.running` flag. A three-second server ticker conditionally advances route step, stores DriverLocation history and emits invalidation. It stops at the route end or delivery termination. GPS state persists across API restarts. No real route API, device GPS or paid mapping tokens are used.

Dashboard calculations count actual workspace documents. Average delivery duration is request-to-completion for delivered records; on-time rate compares completion to each record's service target. Fees sum delivered integer cents. Trend/report graphs use request date as their grouping key, explicitly labelled in the UI.
