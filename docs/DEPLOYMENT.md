# Deployment

## Live deployment — 2026-12-03

- Source: [BitWolf-Technologies/swiftroute](https://github.com/BitWolf-Technologies/swiftroute), branch `main`.
- Dashboard: [swiftroute-web-bw.onrender.com](https://swiftroute-web-bw.onrender.com).
- Flutter customer/driver demo: [swiftroute-mobile-bw.onrender.com](https://swiftroute-mobile-bw.onrender.com).
- API readiness: [swiftroute-api-bw.onrender.com/health](https://swiftroute-api-bw.onrender.com/health).
- Atlas: dedicated SwiftRoute project, `swiftroute-demo` free replica set in AWS Singapore, database `swiftroute`.
- Render Blueprint: [SwiftRoute](https://dashboard.render.com/blueprint/exs-dc8la1afngtc739d159g), in the confirmed company workspace.

All three services are managed by the checked-in Blueprint. API and Next.js use Render free web services in Singapore; Flutter Web uses Render static hosting. Free web services can sleep when idle and need time to wake. The latest user instruction selects Render for the dashboard instead of the original Vercel target.

The database user has `readWrite` access only to `swiftroute`, scoped to this cluster. Atlas permits the Render Singapore outbound CIDRs `74.220.60.0/24` and `74.220.52.0/24`. The connection string is held only in the API service environment; the Blueprint generates its session secret. Keep these ranges current with Render's service connection details.

GitHub Actions runs the web/API and Flutter checks. Blueprint services use `checksPass` for subsequent releases. Inspect the Actions run and each Render deployment before reporting a release as live. The first live release passed four desktop/mobile end-to-end tests, including delivery completion and network reconnect; the deployed Flutter UI also created a request in Atlas.

## MongoDB Atlas

1. Create a dedicated demo project/cluster using a transaction-compatible replica set. Keep it separate from company/client production data.
2. Create a database-specific application user with `readWrite` access only to `swiftroute`. Store its URI as Render's secret `MONGODB_URI`.
3. Restrict Atlas network access to your backend's permitted egress addresses. Use TLS via `mongodb+srv`; never place a URI in `NEXT_PUBLIC_*`, Flutter defines, repository files or browser code.
4. Enable backups/PITR if supported by your selected cluster tier; see OPERATIONS.md for restore verification. The public demo's short data retention is intentional.

## Express on Render

The official-schema-validated `render.yaml` defines the API, Next.js dashboard and Flutter static site, with `/health` API readiness and `checksPass` auto-deploy. It selects free demo tiers.

1. Push this repository to your GitHub repository.
2. Create a Render Blueprint from that repository and `render.yaml`.
3. Provide the prompted `MONGODB_URI`. The checked-in `WEB_ORIGIN` contains the two deployed Render frontend origins; update it when changing hostnames. Origins must be exact HTTPS origins without trailing slashes.
4. The Blueprint generates `SESSION_SECRET`, sets `NODE_ENV=production`, `DEMO_ENABLED=true` and `COOKIE_SECURE=true`.
5. Build: `npm ci --include=dev && npm run build -w @swiftroute/api`. Start: `npm run start -w @swiftroute/api`.
6. API startup connects to Atlas, applies the idempotent migration, initializes Socket.IO and starts GPS/expiry maintenance. No global seed is needed; every visitor gets their own seeded workspace.
7. Check `/health`, then create a demo and verify the documented lifecycle against the deployed API.

Render's platform `PORT` is honored. The backend must be allowed to hold Socket.IO connections. Keep **one API instance**: distributed Socket.IO adapters, rate limits and maintenance ownership are outside this demo's supported configuration. GPS state is stored in MongoDB so simulation can resume after restart without Redis or a persistent disk.

Schema validation is available locally after downloading the current [Render schema](https://render.com/schema/render.yaml.json) to `.demo/render-schema.json`:

```bash
npm run validate:deployment
```

Schema validation verifies structure, not a running cloud deployment or your account entitlements. If Render CLI 2.7+ is installed, also run `render blueprints validate render.yaml` before sync.

References: [Blueprint specification](https://render.com/docs/blueprint-spec), [environment variables](https://render.com/docs/configure-environment-variables), [compute plans](https://render.com/docs/compute-plans).

## Next.js on Render

The Blueprint builds with `npm ci --include=dev && npm run build -w @swiftroute/web`, starts with `npm run start -w @swiftroute/web -- --port $PORT`, and supplies the HTTPS API origin through `NEXT_PUBLIC_API_URL`. Authentication cookies are Secure/HttpOnly. Related custom frontend/API domains are recommended when browser privacy settings block cross-site cookies.

## Optional Next.js on Vercel

1. Import the same repository and select **Next.js**, Root Directory **apps/web**. Enable access to source files outside the root directory so the contracts workspace can be included.
2. Install from the monorepo root with `npm ci` (Vercel normally detects the npm workspace). Build the selected app with `npm run build` from `apps/web`, or use the equivalent workspace build from root.
3. Set `NEXT_PUBLIC_API_URL=https://api.<your-domain>` for each environment before building. This public value contains only the API origin, never database/session credentials.
4. Configure `https://swiftroute.<your-domain>` for the frontend and `https://api.<your-domain>` for the backend. Using related custom domains keeps session cookies same-site for browsers that block third-party cookies. A default `vercel.app` frontend with an unrelated `onrender.com` API can be blocked by browser privacy controls.
5. Add the frontend origin to Render's `WEB_ORIGIN`; redeploy after changes. Vercel preview origins must be individually allowlisted when testing cookie-authenticated previews. Do not allow arbitrary preview-host patterns.
6. Let Vercel's Git integration build previews and production from the configured branches. Connect deployment checks to the passing GitHub Actions checks before releasing. The CI workflow does not publish using stored deployment tokens.
7. Test login/demo, cookie Secure/HttpOnly flags, role switching, reconnect, CSV, reset and API health over HTTPS.

For a public portfolio, link the Vercel URL with a **Try Live Demo** label. Keep the in-app BIT-WOLF attribution and simulation labels visible.

## Flutter Web

From `apps/mobile`, after platform initialization and `flutter pub get`:

```bash
flutter build web --release --dart-define=API_URL=https://api.<your-domain>
```

The Render Blueprint runs `scripts/build-flutter-web.sh`, which installs the pinned Flutter 3.50.1 SDK, resolves the locked Dart dependencies and compiles against `FLUTTER_WEB_API_URL`. It publishes `apps/mobile/build/web` with SPA fallback to `/index.html`. For other static hosting, publish the same output with HTTPS and correct MIME types and add its exact origin to `WEB_ORIGIN`. Flutter uses in-memory bearer credentials in browsers; sessions must be re-established after a page reload.

Android and iOS release build commands and signing prerequisites are in the root README. No store signing credentials or paid accounts are bundled. Do not ship an HTTP local API endpoint in release builds.

## Docker alternative

Build from the repository root:

```bash
docker build -f apps/api/Dockerfile -t swiftroute-api .
docker run --env-file .env -p 4000:4000 swiftroute-api
```

Use a transaction-compatible MongoDB URI reachable from the container and production-appropriate environment values. The image runs as the unprivileged `node` user. The Compose database is intended for a host-based local app, not an internet-facing MongoDB deployment.

## Release verification and rollback

- Run lint, typecheck, unit/integration tests, build, dependency audit and Playwright checks.
- Confirm Atlas backups, migration version and origin configuration.
- Release the API first when schema/API changes remain backward compatible; then the web/mobile clients.
- Run the walkthrough on the deployed custom domains and separately test a second visitor workspace.
- Roll back to a previously verified Render/Vercel build when necessary. Use forward-compatible migrations; do not assume an application rollback reverses a database migration.
- Use the documented backup recovery drill for data recovery rather than deleting collections in place.
