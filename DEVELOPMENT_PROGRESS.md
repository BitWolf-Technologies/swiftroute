# SwiftRoute development progress

## Completed

- Made the fixed sidebar independently scrollable on short desktop and mobile viewports, preserving natural content height and containing scroll gestures (2026-12-04).
- Reviewed requirements and resolved conflicts in favor of Flutter and MongoDB.
- Established architecture, schema relationships, permissions, navigation, API and milestones in PROJECT_PLAN.md.
- Implemented modular Express/Mongoose API, scoped sessions, bcrypt login and role switching.
- Implemented schemas, indexes, migrations 001–002, realistic per-visitor seed records and request quotas.
- Implemented transactional lifecycle, reservations, rejection/retry, GPS history, proof, audit and notifications.
- Implemented responsive Next.js management, customer and driver experiences with live synchronization, reports and themes.
- Implemented Flutter customer/driver flows and generated Android, iOS and Web runners with SwiftRoute branding.
- Added README, architecture/API/security/deployment/backup guides and GitHub Actions.
- Applied the requested burnt orange, deep brown, light orange, warm cream and dark gray identity across web/Flutter themes, charts, tracking routes and app icons (2026-12-01).

## Under development

- None. Implementation and local verification are complete.

## Remaining

- Signed native package builds require the Android toolchain and macOS/Xcode/signing setup. Instructions are included.

## Discovered issues

- Empty initial workspace.
- Initial MongoDB/Flutter runtime downloads failed; local verified runtimes were subsequently obtained.
- Android SDK/JDK and macOS/Xcode are unavailable for native package builds.

## Resolved issues

- Conflicting React Native/PostgreSQL specification overridden by mandatory Flutter/MongoDB stack.
- Same-driver failed-delivery retry, contracts ESM output, mobile SVG/table/dialog layout issues, Flutter consumer signature and current Material migration.
- Stateful modal controller lifecycle, provider/socket disposal, predictable workspace IDs, mobile reset role preservation and generated-output lint scope.

## Testing results

- 16 Vitest/Supertest tests passed against a real replica set.
- 4 desktop/mobile Playwright tests passed, including complete workflow and reconnect.
- Lint, TypeScript checks, production builds and official Render schema validation passed.
- npm audit: zero vulnerabilities including development dependencies.
- Flutter analyzer passed; 8 unit/widget tests passed; JavaScript Web release built.
- Flutter Web full-flow integration passed with zero framework exceptions, including shutdown. Detailed evidence in docs/QA_REPORT.md.
- Compiled Flutter release browser smoke passed: isolated demo started, delivery records loaded from the API, zero browser exceptions.
- Colour refresh (2026-12-01): web lint/types/build and light/dark/mobile visual checks passed; Flutter analyzer, 8 unit/widget tests, release build and browser smoke passed.

## Known limitations

- Public demo external services are deliberately simulated.
- One API instance; no distributed Socket.IO/rate-limit coordination.
- Flutter JavaScript Web supported; selected plugins do not support WebAssembly.
- Native Android/iOS package builds remain platform/operator prerequisites.

## Deployment status

- Local API and production Next.js demo verified; Flutter release Web output built and served at localhost:8080.
- Source published to BitWolf-Technologies/swiftroute on GitHub (2026-12-03).
- Next.js dashboard, Express API and Flutter Web deployed to Render; dedicated SwiftRoute database deployed to MongoDB Atlas.
- Four live desktop/mobile Playwright tests passed, including the delivery lifecycle and reconnect. Deployed Flutter Web created a delivery in Atlas and served the orange favicon without browser errors.
- Resolved the newly published transitive WebSocket advisory with a compatible patched 8.x override and clean-lockfile installation; npm audit reports zero vulnerabilities.
- Vercel/Render/Atlas guides, schema-validated Blueprint, Docker files and CI included; real external services remain disabled and no signing credentials are provisioned.
- Current local previews use `.demo/runtime-tmp` through process-local `TEMP`/`TMP` overrides after the system temporary drive ran out of space; no unrelated files were removed.
