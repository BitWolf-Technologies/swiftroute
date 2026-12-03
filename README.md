# SwiftRoute

Delivery management, dispatch and simulated live tracking for **BIT-WOLF’s portfolio**. Next.js administration and browser customer/driver interfaces share an Express/MongoDB backend with a Flutter mobile application.

**Demo Project — Developed by BIT-WOLF**

**Live demos:** [Operations dashboard](https://swiftroute-web-bw.onrender.com) · [Flutter customer/driver app](https://swiftroute-mobile-bw.onrender.com) · [API health](https://swiftroute-api-bw.onrender.com/health). Choose **Try Live Demo** for an isolated workspace. Render free web services can take time to wake after inactivity. See [deployment details](docs/DEPLOYMENT.md).

## What is implemented

- Isolated visitor workspaces with **20 drivers, 100 customers and 240 deliveries** each.
- Customer request creation, fee estimation, cancellation, history, tracking and in-app updates.
- Dispatcher overview, manual assignment/reassignment, failed-delivery recovery, searchable/sortable/paginated deliveries, driver availability, customer directory, CSV reports and audit history.
- Assigned-driver acceptance/rejection, pickup, transit, simulated GPS, failure reporting and fictional recipient proof.
- Database-derived KPIs and charts, responsive layouts, light/dark appearance, loading/error/empty states, confirmation dialogs and notifications.
- Server sessions, bcrypt passwords, role/record/workspace authorization, validated input, Helmet, origin checks, rate limits, session revocation and safe per-workspace reset.
- Transactional delivery changes, unique/compound indexes, versioned migration, audit/status history and a persistent GPS position that can resume after API restarts.
- Flutter customer/driver app using Material 3, Riverpod, GoRouter, Dio, secure storage, Shared Preferences, Socket.IO and FL Chart.

## Technology and repository

```text
apps/
  api/src/
    controllers/     HTTP handlers and response serialization
    middleware/      Session authentication and role checks
    models/          Mongoose schemas, relationships and indexes
    routes/          REST endpoint registration
    scripts/         Versioned migration and seed commands
    services/        Transactional lifecycle, analytics, fictional seed data
    validators/      Pagination, IDs and safe literal search
    utils/           Typed HTTP errors
    app.ts           Express security/configuration and errors
    realtime.ts      Authenticated Socket.IO invalidation channels
    server.ts        Startup, GPS simulation and expiry cleanup
  web/src/
    app/             Next.js App Router entry points and styles
    components/      Shell, individual views, map, forms and shadcn-style UI
    lib/             API client, CSV download and class utilities
  mobile/
    lib/core/        API/session/state/domain services
    lib/screens/     Customer and driver screens
    lib/widgets/     Map, statuses, loading and error UI
    test/            Unit and widget tests
    integration_test/ Customer request flow
packages/contracts/  Shared TypeScript types, Zod contracts and lifecycle
tests/e2e/           Desktop and mobile Playwright workflows
scripts/             Local runtime and deployment validation
docs/                Operations, security, deployment and QA evidence
```

The mandatory Flutter/MongoDB stack overrides the conflicting React Native/Expo/PostgreSQL section of the original brief. Zustand, Redis and BullMQ are unnecessary for this single-instance simulation: TanStack Query manages web server state; GPS state persists in MongoDB and a small in-process ticker advances it. No paid mapping service is required.

## Local installation

Use **Node.js 24 LTS**, npm and either MongoDB 7+ as a replica set or MongoDB Atlas. The package minimum is Node 22.12; deployment and CI select Node 24. The dependency lockfile is committed. Do not expose a local unauthenticated MongoDB port publicly.

```bash
npm ci
cp .env.example .env
```

On PowerShell use `Copy-Item .env.example .env`. Change `SESSION_SECRET` to a random string of at least 32 characters. Never commit `.env`.

### Quick demonstration without a database installation

```bash
npm run demo
```

This launches a genuine local MongoDB replica set through `mongodb-memory-server`, the API at **http://localhost:4000** and Next.js at **http://localhost:3000**. Its first launch downloads a MongoDB test binary. A compatible local binary can be supplied with `MONGOMS_SYSTEM_BINARY`; on Windows the launcher also recognizes `.demo/mongod.exe`. Each browser chooses **Try Live Demo** to create its own data. The local quick-demo database is ephemeral and ends with the launcher. Atlas/local persistent MongoDB is used for deployment and normal development.

For a local production-build preview:

```bash
npm run build
npm run demo -- --production
```

`--production` uses compiled API/Next.js output, with local-only nonsecure cookies on HTTP. Production deployments instead enforce HTTPS cookies and a nondefault secret.

### Persistent development database

With Docker installed:

```bash
docker compose up -d --wait
npm run db:migrate
npm run dev
```

The included Compose service is **local-only**, initializes `rs0` and stores data in a named volume. Set `MONGODB_URI` in root `.env`. `npm run dev` loads root environment variables before starting both services. If starting the web workspace separately, put its `NEXT_PUBLIC_API_URL` in `apps/web/.env.local` or export it in the process environment.

`npm run db:seed` creates an additional isolated workspace and prints its fictional account credentials and workspace ID. It does not delete existing data. API startup applies the idempotent migration, and `npm run db:migrate` runs it explicitly.

## Demo credentials and walkthrough

Public visitors need no registration or password. Use the demo role selector to move between interfaces within the same workspace. An existing workspace can also be opened on another device through Sign in:

| Role                    | Email                      | Password         |
| ----------------------- | -------------------------- | ---------------- |
| Administrator           | `admin@swiftroute.demo`    | `SwiftDemo!2026` |
| Customer                | `customer@swiftroute.demo` | `SwiftDemo!2026` |
| Driver (Oliver Bennett) | `driver@swiftroute.demo`   | `SwiftDemo!2026` |

**The workspace ID from Settings is also required for password login.** These accounts only grant access to fictional demo data. Sessions expire after 8 hours; workspaces expire after 24 hours. Role switching revokes the session being switched. To test two simultaneous interfaces, sign in separately in a second browser context/device with the same workspace ID.

1. Open the browser demo and switch to **Customer**.
2. Click **New delivery**; keep the fictional sample addresses and confirm.
3. Switch to **Administrator**, open **Deliveries**, search the new tracking ID and open it.
4. Choose an available driver, such as **Oliver Bennett**, and assign.
5. Click **Continue as assigned driver** inside details. This selects the correct driver even if another driver was chosen.
6. Open the assignment; **Accept assignment → Confirm pickup → Start delivery**.
7. Click **Start simulated tracking**. Coordinates advance every three seconds along the fictional route.
8. Switch to **Customer** and open the delivery to observe its status, map and timeline; use **Delivery history** after completion.
9. Return to the assigned driver and **Complete delivery** with a fictional recipient and confirmation code **4826**.
10. Return to **Administrator → Overview / Reports** to see the completion and fee totals update.

Driver rejection returns an assignment to Requested. A failed delivery can be reassigned, including to the same driver after resolving the issue. Drivers cannot progress another driver's delivery. Customers may cancel only their own requested/assigned deliveries. Admins can cancel pending requests; drivers control physical progress.

Settings → Reset demo data requires confirmation and replaces only the current workspace, invalidating its old sessions. Other visitors remain unaffected.

## Flutter setup and builds

Install Flutter 3.50.1 (Dart 3.14+), Git and the platform toolchains. The source targets Android, iOS and Flutter Web and uses the official standalone `material_ui` package for Material 3. Material icons and the fictional map need no location permission.

From the repository root, if platform runner files need regeneration:

```powershell
./scripts/bootstrap-mobile.ps1
```

Or:

```bash
cd apps/mobile
flutter create --platforms=android,ios,web --org com.bitwolf --project-name swiftroute .
flutter pub get
flutter analyze
flutter test
flutter run -d chrome --web-port 8080 --dart-define=API_URL=http://localhost:4000
```

Add `http://localhost:8080` to the backend's comma-separated `WEB_ORIGIN` for Flutter Web and restart the API. Android Emulator uses `http://10.0.2.2:4000`; an iOS Simulator uses `http://localhost:4000`. For physical devices, use a reachable HTTPS API URL. Debug HTTP networking is suitable only for local demos; release builds should use HTTPS.

For Android install the Android SDK and JDK 17+ (Android Studio supplies the toolchain), run `flutter doctor -v` and accept SDK licenses using `flutter doctor --android-licenses`. Configure signing before release builds: generate your own private keystore using `keytool`, copy `android/key.properties.example` to `android/key.properties`, and fill its private path/password/alias values. Signing files and keystores are ignored by Git. Release builds use that signing configuration; they do not silently use a debug key. For a local unshipped package use `flutter build apk --debug`.

```bash
flutter build apk --release --dart-define=API_URL=https://api.your-domain.example
flutter build appbundle --release --dart-define=API_URL=https://api.your-domain.example
flutter build web --release --dart-define=API_URL=https://api.your-domain.example
```

On compatible macOS with Xcode, Apple developer signing and CocoaPods:

```bash
flutter build ios --release --dart-define=API_URL=https://api.your-domain.example
flutter build ipa --release --dart-define=API_URL=https://api.your-domain.example
```

Configure Android release signing and Apple team/bundle IDs for an actual store release. The portfolio browser demo is also available through Next.js without installing Flutter. Flutter native stores its session in Flutter Secure Storage; Flutter Web deliberately holds bearer tokens only in memory, so refresh requires signing in again. Non-sensitive theme preferences use Shared Preferences.

To connect Flutter and browser to the same workflow, sign in with the web workspace ID and driver/customer credentials. Mobile role switching stays in that workspace; administrative assignment is performed in the web dashboard.

## Tests and checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=high
npx playwright install chromium
# In another terminal: npm run demo -- --production
npm run test:e2e
```

Unit and Supertest integration tests use an actual temporary MongoDB replica set. They verify lifecycle/validation, role and tenant authorization, atomic driver reservation under concurrency, proof/history/notification consistency, failed-delivery retry, search/pagination, login/logout, reset isolation and Socket.IO reconnect/invalidation.

Playwright runs the entire customer → dispatcher → driver → delivered flow at desktop and mobile viewport sizes, simulates a network interruption, verifies the dashboard total and report download, checks directories and notifications, and exercises theme/reset. It requires the API and web servers running.

Flutter integration tests require the API and a browser/device runner:

```bash
cd apps/mobile
flutter test
flutter test integration_test/app_test.dart -d <device-id> --dart-define=API_URL=<reachable-api>
```

For browser integration, start a matching `chromedriver --port=4444`, then run from `apps/mobile`:

```bash
flutter drive --driver=test_driver/integration_test.dart --target=integration_test/app_test.dart -d web-server --web-port=8080 --browser-name=chrome --chrome-binary=<path-to-chrome> --headless --dart-define=API_URL=http://localhost:4000
```

The Flutter integration suite uses customer and driver UI actions plus the real admin assignment API. It records proof and verifies resulting analytics in the same isolated workspace. Flutter's `flutter test -d chrome` does not support integration tests; use the WebDriver command above.

After building Flutter Web, `npm run demo:mobile` serves its release output at **http://localhost:8080** (keep `npm run demo` running for the shared API). This is a local preview server; use the static hosting instructions for public deployment.

See [QA evidence](docs/QA_REPORT.md) for actual executed results and platform limitations. A test file being present is not a claim that it was run.

## Deployment and operations

- [Deployment guide](docs/DEPLOYMENT.md): Vercel frontend, Render backend, Atlas database and Flutter Web.
- [Architecture and API](docs/ARCHITECTURE.md): models, permissions, endpoints, invariants and synchronization.
- [Security](docs/SECURITY.md): demo isolation, session handling, validation and public-demo boundaries.
- [Backup and recovery](docs/OPERATIONS.md): backup, restore, retention and recovery drills.
- [Roadmap](PROJECT_PLAN.md) and [development progress](DEVELOPMENT_PROGRESS.md).

GitHub Actions runs quality checks and browser/native-web jobs. Deployment is prepared in `render.yaml` and the monorepo configuration; cloud resources, DNS, signing and GitHub/Vercel/Render project connections must be configured before publishing. **No public cloud deployment is claimed.**

## Deliberately simulated services and limits

- Fictional city map, coordinates, addresses, recipients and business records.
- GPS simulation only; no visitor geolocation, camera or microphone permissions.
- Confirmation-code proof only; no photo uploads, genuine signatures or identity verification.
- In-app notifications only; no email, SMS, push or payment processing.
- Navigation shows route instructions inside the demo rather than opening real addresses.
- One API instance is the supported deployment shape. Horizontal scaling requires a Socket.IO shared adapter and distributed rate limiting; no cross-instance guarantees are claimed.
- Quick-demo MongoDB is ephemeral. Deployed workspace data resides in Atlas but deliberately expires after 24 hours. Status/audit history remains immutable during that workspace's lifetime, then is removed only by its explicit reset or expiration cleanup.
- CSV export is bounded at 10,000 rows; list pages at 100 rows. Per-workspace request creation has a safety cap. This is a portfolio demonstration, not a certified production logistics system.
