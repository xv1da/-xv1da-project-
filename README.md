# GameStream Hub

GameStream Hub is a native mobile live-streaming studio for Android first, with a planned iOS implementation.

## Product commitments

- Global audience.
- Free core app: no subscription, paywall, paid multistream limit or paid layout editor.
- Mobile-native experience; this is not a website or PWA.
- Opt-in diagnostic reports so testers can share bugs and help improve releases.

## Development status

This repository is under active native rebuild on the `feature/native-streaming-rebuild` branch.

The current React Native screen and diagnostic-report foundation are early scaffolding only. The Android native project, screen capture, media encoding, RTMP/RTMPS publishing and installable APK pipeline are not yet complete. Do not treat the app as a functioning live-streaming product until the acceptance tests in `docs/STREAMING_APP_BUILD_PLAN.md` pass.

## Requirements

- Node.js 22.11 or newer.
- Android SDK and a supported JDK for local Android builds.
- A physical Android device for capture and live-stream testing.

## Commands

- `npm install` — install JavaScript dependencies.
- `npm start` — start Metro.
- `npm run android` — build and install on a connected Android device (once the Android project is present).
- `npm test -- --runInBand` — run unit tests.

## Privacy

Diagnostic sharing is opt-in. Never include stream keys, passwords, private content or credential-bearing destination URLs in logs or reports.
