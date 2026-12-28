# GameStream Hub

GameStream Hub is a native Android-first mobile live-streaming studio, with a separate iOS implementation planned.

## Product commitments

- Global audience.
- Free core app: no subscription, paywall, paid multistream limit or paid layout editor.
- Mobile-native experience; this is not a website or PWA.
- Opt-in diagnostic reports so testers can share bugs and help improve releases.

## Current development status

Development is isolated on `feature/native-streaming-rebuild`; `main` is intentionally unchanged.

The repository contains an Android native MediaProjection/RootEncoder streaming path, RTMP destination setup (up to three manual RTMP/RTMPS outputs), a landscape scene editor, text/banner stream rendering, local scene and credential storage, a private floating HUD preview shell, and a GitHub Actions debug APK build.

This is an early beta foundation, not a release-ready streaming product. The HUD is not connected to live chat and is blocked during streaming until private-window capture exclusion is verified. The broadcast renderer currently supports text and banner layers only; camera, image, chat and event composition remain incomplete. Real RTMP delivery, multi-device behavior, audio quality, lifecycle recovery and performance still require physical-device testing.

See [the build plan and acceptance gates](docs/STREAMING_APP_BUILD_PLAN.md) for the full feature checklist and outstanding work.

## Requirements

- Node.js 22.11 or newer.
- Android SDK and a supported JDK for local Android builds.
- A physical Android device for capture and live-stream testing.

## Commands

- `npm install` — install JavaScript dependencies.
- `npm start` — start Metro.
- `npm run android` — build and install on a connected Android device.
- `npm test -- --runInBand` — run unit tests.
- `npm run lint` — run ESLint.
- `npm run typecheck` — run TypeScript checks.

## Privacy and release safety

Diagnostic sharing is opt-in. Never include stream keys, passwords, private content or credential-bearing destination URLs in logs or reports. Debug signing credentials are not release signing credentials. Release signing must use owner-controlled secrets outside the repository.
