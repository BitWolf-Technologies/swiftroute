# SwiftRoute QA report

Core verification date: **2026-11-30**; colour refresh verification: **2026-12-01**. Results below distinguish executed checks from deployment or platform prerequisites.

## Colour refresh

Applied primary `#EA580C`, secondary `#431407`, accent `#FDBA74`, background `#FFF7ED` and text `#1F2937` to the web and Flutter interfaces. Warm tonal variants support dark mode, surfaces and readable labels. Primary button labels use a darker brown variant for normal-text contrast; success/error indicators retain their semantic colours.

Web lint, TypeScript checks and production build passed. Browser checks confirmed the computed primary/background/text colours, light and dark desktop views, mobile layout without horizontal overflow and zero browser exceptions. Flutter analysis reported no issues, all 8 existing unit/widget tests passed, and the refreshed release Web build passed. Its browser smoke loaded delivery records through the API with zero browser exceptions.

## Live verification — 2026-12-03

Render reported the API, Next.js dashboard and Flutter static site deployments as `live`. The API readiness endpoint returned 200 while connected to the dedicated Atlas cluster. All **4 Playwright desktop/mobile tests passed against the public Render URLs**, including request/assignment/driver proof, customer history, dashboard updates, reconnect, directories, notifications and reset. The deployed Flutter release started an isolated workspace and created a fictional request through its UI; the burnt orange favicon returned 200 and no browser exceptions were observed.

Additional live API checks passed: unauthenticated access returned 401, invalid role input 400, an untrusted origin 403, another visitor's delivery ID 404 and customer audit access 403. Issued cookies carried Secure, HttpOnly and SameSite=None flags. Recent API/dashboard logs contained no error-level entries during verification.

The first GitHub Actions run passed API tests, types, lint, production builds and the Flutter job, but its dependency audit detected the newly published `ws` advisory GHSA-37g9-w4hg-h9qr. A compatible `ws` 8.x override now resolves to **8.23.1** throughout the lockfile; a clean `npm ci` followed by `npm audit` reported **zero vulnerabilities**. Subsequent releases retain the audit gate.

## Verified story

A customer creates a fictional request through the UI → Express validates and stores it in MongoDB → an administrator atomically reserves a driver → the assigned driver accepts, picks up and starts transit → simulated coordinates persist and synchronize → recipient proof commits with history/notifications/audit → customer history and dashboard aggregations show completion.

## Executed checks

| Check                               | Result                       | Evidence / scope                                                                                                                                                 |
| ----------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript unit and API integration | Passed, **16 tests**         | Vitest + Supertest, real local MongoDB 7.0.24 replica set                                                                                                        |
| Next.js desktop/mobile end-to-end   | Passed, **4 tests**          | Chromium desktop and iPhone 13 viewport, full lifecycle and network interruption                                                                                 |
| ESLint                              | Passed                       | Web, API and shared TypeScript modules                                                                                                                           |
| Type checking                       | Passed                       | API, web, shared contracts and Playwright/config TypeScript                                                                                                      |
| Production builds                   | Passed                       | Shared contracts, compiled Express ESM and Next.js 16.4.6                                                                                                        |
| Dependency audit                    | Passed                       | `npm audit --audit-level=high`: **0 vulnerabilities**, including dev dependencies                                                                                |
| Render Blueprint structure          | Passed                       | Validated against downloaded official JSON Schema using Ajv 2020                                                                                                 |
| Flutter analysis                    | Passed                       | Flutter **3.50.1**, Dart **3.14.0**, no issues                                                                                                                   |
| Flutter unit/widget tests           | Passed, **8 tests**          | Quotes, route bounds, onboarding, statuses and dialog lifecycle regressions                                                                                      |
| Flutter release Web build           | Passed                       | JavaScript build in `apps/mobile/build/web`                                                                                                                      |
| Flutter release browser smoke       | Passed                       | Compiled release started an isolated customer demo and loaded delivery records through the API; zero browser exceptions                                          |
| Flutter Web integration             | Passed, **1 full-flow test** | Official integration_test + matching ChromeDriver; request, dispatch API, driver actions, GPS, proof, customer history and analytics; **0 framework exceptions** |

## Coverage and boundaries

- Unauthenticated business access, untrusted mutation origins, malformed JSON, invalid IDs, pagination limits, package validation and spoofed tenant/fee/status fields.
- Customer/admin/driver role checks, forbidden management endpoints and other drivers'/workspaces' delivery IDs returning 403/404.
- Sequential status enforcement, valid proof code, terminal-state immutability, permanent ordered history and unique proof.
- Concurrent assignment to the same driver: one request succeeds and one conflicts, leaving exactly one reservation.
- Rejection, failed delivery, same-driver retry, cancellation and reservation release.
- Bcrypt login, invalid passwords, logout, role-switch revocation and isolated reset.
- Atomic per-workspace request cap and rejected request integrity.
- Driver availability ownership, immutable role on profile updates, and audit records.
- Socket.IO authentication/reconnect and payloads containing only invalidation timestamps, with data read through role-scoped REST.
- Simulated GPS persistence, proof/history/notification/audit consistency and database-derived dashboard totals.
- Browser search, directory routes, empty states, notifications read state, CSV download, themes, reset confirmation and mobile overflow.

## Visual verification

Desktop and mobile screenshots were inspected from Playwright runs. The review caught and corrected an unintended filled SVG path, oversized map icons, and a visually hidden table header escaping its horizontal scroll container. The mobile lifecycle now completes through its scrollable dialogs. Map markers, route labels, status badges, charts and table layouts use the fictional SwiftRoute identity and BIT-WOLF attribution.

Screenshots and Playwright traces are local artifacts under `.demo`, `test-results` and `playwright-report`; these generated artifacts are ignored by Git. Regenerate using `npm run test:e2e` with the local demo running.

## Resolved defects

1. Failed-delivery retry incorrectly rejected the previously assigned driver after release. The transactional assignment rule now allows that valid retry and has an integration regression test.
2. Shared contracts initially emitted CommonJS inside an ESM API build. Package/module configuration and explicit extensions now produce a working production API.
3. Mobile table accessibility text affected document width and dialog hit testing. Its scroll container now establishes the containing block; mobile overflow checks use document client width.
4. Flutter's ConsumerWidget signature and a malformed widget expression were corrected through native analysis/formatting.
5. Current Flutter deprecates the bundled Material library. The application uses official `material_ui` with the documented compatibility bridge for dependencies.
6. The onboarding widget test initially assumed offscreen lazy-list content existed. It now exercises scrolling before asserting the demo action and simulation notice.
7. Driver availability/profile updates now publish realtime invalidation and commit their audit records transactionally.
8. Flutter proof/login/profile dialogs disposed text controllers before their closing animation finished. Stateful dialog components now own controller disposal, with three regression tests.
9. Socket disconnect callbacks attempted to read a disposed Riverpod container during teardown. Listener cleanup and mounted guards now prevent those callbacks; the full integration run passes through shutdown.
10. Demo workspace IDs now contain 96 cryptographically random bits, preventing scope prediction with shared demo passwords. Reset supports preserving the mobile role.
11. ESLint's search included generated Flutter JavaScript. The mobile tree now uses its dedicated Flutter analyzer and is excluded from ESLint.

## Limits and unexecuted checks

- Android APK/AAB compilation and device tests were not run: Android SDK/JDK are not configured in this environment.
- iOS build, signing and device execution require compatible macOS/Xcode and an Apple signing team; this Windows environment cannot perform them.
- Flutter Web is a verified JavaScript build. WebAssembly is not supported by the selected secure-storage/Socket.IO web dependencies; the build's Wasm dry run reports that limitation, without preventing the JavaScript release build.
- Docker image construction, custom DNS and Atlas backup restoration have not been executed here. Their configuration/instructions are supplied for the operator. The free Atlas tier does not provide dedicated-tier backup/PITR guarantees; follow the manual backup procedure before promoting to a production workload.
- Security tests cover specified application boundaries; this is not a penetration-test certification, load benchmark or production compliance audit.
- The supported deployment is one API instance. Multi-instance Socket.IO/rate limiting/maintenance coordination remains outside scope.
- Real GPS, map routing, photo/signature proof, push, email, SMS and payments are deliberately absent/simulated, not represented as tested external services.
