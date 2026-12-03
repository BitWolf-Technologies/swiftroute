# Security model

## Authentication and permissions

Workspace access IDs use 96 cryptographically random bits inside MongoDB ObjectIds, rather than timestamp/counter-generated IDs. This prevents one visitor from predicting another workspace's login scope despite the intentionally shared fictional demo passwords. Share your workspace ID only when deliberately testing the same demo across devices.

All business routes require a server-verified session. Passwords are bcrypt cost 12 hashes and excluded from normal Mongoose selections. Tokens contain 32 random bytes; the server stores only a secret-bound SHA-256 digest. Sessions expire after eight hours, support logout/revocation and are invalidated by workspace expiry or generation changes.

Browser cookies are HttpOnly. Production refuses startup without a nondefault session secret and Secure cookies. Deploy related frontend/API custom domains to avoid third-party cookie restrictions. Native Flutter stores tokens through Flutter Secure Storage. Flutter Web keeps them in memory. Secrets never appear in public build variables.

Roles are checked in Express, not inferred from hidden navigation. Customer and driver record queries include their profile IDs as well as workspace ID. Foreign IDs resolve to 404. Admin-only directories, analytics, audit/export and assignment routes reject other roles with 403. Demo switching is intentionally available only while `DEMO_ENABLED=true` and only among principals of the authenticated workspace. These are fictional workspaces and must never be mixed with real production business data.

## Input and request protection

- Zod allowlisted schemas trim/cap strings, reject invalid IDs/states/proof and validate weights/pagination. Unknown financial/tenant/status fields are discarded.
- MongoDB query objects are assembled server-side. User search is escaped as a literal regular expression, preventing operator injection and pathological regex construction.
- Request bodies are limited to 32 KB. Per-IP limits protect general API traffic, demo creation/reset and password login. A per-workspace creation cap limits document growth.
- Helmet supplies API security headers. CORS and mutating-request origin checks allow only configured origins. JSON-only request bodies prevent cross-site HTML forms from performing mutations. API responses use `Cache-Control: no-store`.
- React escapes text interpolation. No user-controlled HTML rendering, upload execution or external URL fetch endpoints exist.
- CSV output escapes quotes and neutralizes formula-leading characters.
- Lifecycle changes and conditional driver reservations use transactions; callers cannot skip states, forge a fee, deliver with invalid proof or claim another driver’s work.

## Realtime and simulation

Socket authentication uses the same sessions as REST. Workspace rooms receive only a timestamp indicating that clients should refetch. No delivery, recipient, driver, notification or location data is broadcast outside REST authorization. Connections are revalidated periodically. Reconnect refetches current state instead of relying on missed events.

No real device location, camera, microphone, email, SMS, push, payment, map API or recipient identity services are configured. Confirmation-code proof is visibly simulated. Public users cannot access deployment environment settings, database administration or other production services through this app.

## Retention and operational boundaries

Visitor workspaces expire after 24 hours. Authorization blocks expired workspaces immediately; cleanup removes their scoped collections periodically. Explicit reset replaces only the current workspace and invalidates its old sessions. Status/audit events are append-only for the lifetime of a workspace, with imported fictional history clearly marked.

The supported topology is one API process. At larger scale, use a shared rate limiter, Socket.IO adapter, distributed maintenance ownership and account-level abuse controls before adding replicas. The included rate limiter is not a DDoS mitigation service. Use dedicated least-privilege Atlas credentials, restricted network access, HTTPS, backups and host-level monitoring.

This is a carefully bounded portfolio demonstration. It has no MFA, self-service registration, real payment processing, PII compliance certification or production incident SLA. Test coverage and executed evidence are in QA_REPORT.md. Report security concerns privately to your BIT-WOLF project owner; no automated external messaging is configured.
