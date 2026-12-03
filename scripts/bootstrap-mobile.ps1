$ErrorActionPreference = 'Stop'
$taskMobile = Join-Path $PSScriptRoot '../apps/mobile'
Push-Location $taskMobile
try {
  flutter create --platforms=android,ios,web --org com.bitwolf --project-name swiftroute .
  flutter pub get
  flutter analyze
  flutter test
} finally { Pop-Location }
