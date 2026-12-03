# SwiftRoute mobile

Flutter customer and driver app for SwiftRoute. Demo Project — Developed by BIT-WOLF.

## Run and verify

The Android, iOS and Web runners are included. Use a Flutter 3.50.1 SDK with Dart 3.14 or later.

```bash
flutter pub get
flutter analyze
flutter test
flutter run -d chrome --web-port 8080 --dart-define=API_URL=http://localhost:4000
flutter build web --release --dart-define=API_URL=https://api.your-domain.example
```

Start the shared backend from the repository root using `npm run demo`. The backend must allow the Flutter Web origin. For Android Emulator use `http://10.0.2.2:4000`; debug builds allow cleartext local development. Release builds and physical devices should use a reachable HTTPS API.

Choose a customer/driver demo or sign in using the workspace ID from web Settings to share the same workflow. Administrators assign drivers in the web dashboard. Proof code **4826**, fictional addresses, simulated GPS and in-app notifications need no real external services or location permissions.

Riverpod manages state, GoRouter navigation, Dio REST, Flutter Secure Storage native sessions, Shared Preferences appearance, Socket.IO synchronization and FL Chart activity. Browser bearer sessions remain in memory and require sign-in after reload.

See the [root README](../../README.md) for credentials, walkthrough, APK/AAB/iOS signing and build instructions, deployment and limitations. Executed results are recorded in [QA_REPORT.md](../../docs/QA_REPORT.md).
