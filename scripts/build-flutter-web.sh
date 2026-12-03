#!/usr/bin/env bash
set -euo pipefail
case "${FLUTTER_WEB_API_URL:-}" in
  https://*) ;;
  *) echo 'FLUTTER_WEB_API_URL must be an HTTPS API origin.' >&2; exit 1 ;;
esac
flutter_version=3.50.1
flutter_dir="${RENDER_CACHE_DIR:-$PWD/.render-cache}/flutter-${flutter_version}"
if [ ! -x "$flutter_dir/bin/flutter" ]; then
  mkdir -p "$(dirname "$flutter_dir")"
  git clone --depth 1 --branch "$flutter_version" https://github.com/flutter/flutter.git "$flutter_dir"
fi
export PATH="$flutter_dir/bin:$PATH"
flutter config --no-analytics
flutter --no-version-check precache --web
cd apps/mobile
flutter --no-version-check pub get --enforce-lockfile
flutter --no-version-check build web --release --no-wasm-dry-run --dart-define="API_URL=$FLUTTER_WEB_API_URL"
