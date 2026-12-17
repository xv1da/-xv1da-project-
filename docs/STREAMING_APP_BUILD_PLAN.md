# GameStream Hub — Native Streaming Build Plan

## Current repository audit (2026-12-17)

The target product repository is `xv1da/-xv1da-project-`, with `main` as its default branch.

### Confirmed blockers

- `App.tsx` is browser-oriented React (DOM elements, browser APIs and web UI components), while `package.json` declares React Native CLI dependencies. The current project is a mixed/inconsistent web/native setup.
- No tracked `android/` directory, `ios/` directory or GitHub Actions workflow exists in the repository tree. A native APK/IPA cannot currently be built from this checkout.
- `useStreaming.ts` uses browser `getDisplayMedia` and `MediaRecorder`. It records a local WebM file; it does not publish RTMP/RTMPS packets to streaming services.
- The current stream-start path does not create platform output connections; `activePlatforms` is not populated by a real streaming transport.
- Stream keys are held in app-side storage. Before release, credentials must be protected using Android Keystore / iOS Keychain and must never be logged or sent to analytics.
- `xv1da/OmniRoute` is a separate AI gateway project (LLM/provider routing), not a live-video or RTMP routing engine. It should not be embedded as the streaming transport.

## Product target

A mobile-first live production studio inspired by the feature categories of Omlet Arcade, Streamlabs Mobile and PRISM Live Studio, with no subscription gate for core multistreaming or layout editing.

### Core user workflows

1. Configure destinations (YouTube, Twitch, Facebook Live and custom RTMP/RTMPS endpoints) using each provider's supported stream URL/key.
2. Preview phone screen capture, microphone and optional camera.
3. Build scenes with draggable/resizable camera, image, text, banner and overlay layers.
4. Choose resolution, frame rate, bitrate and audio options supported by the device/network.
5. Start/stop a live session and see per-destination connection/health state.
6. Save reusable scenes, overlays and banners locally.
7. Record locally when device storage and encoding capacity permit.

## Recommended implementation sequence

### Phase 1 — Stabilise the application shell
- Choose one coherent architecture: React Native CLI for the native mobile app, with a native Android project committed in `android/`.
- Move browser-only UI dependencies out of the native entry point and use React Native-compatible navigation, controls and storage.
- Keep a web preview separate if useful; do not present a PWA as a native streaming app.

### Phase 2 — Android capture and streaming engine
- Implement MediaProjection capture with explicit user consent and a foreground service/notification while capture is active.
- Implement camera/microphone capture, audio routing, orientation handling, lifecycle handling and thermal/battery safeguards.
- Composite scene layers into encoded output using a native rendering pipeline.
- Encode H.264 video and AAC audio using Android MediaCodec where supported.
- Publish to each destination through independent RTMP/RTMPS outputs, with per-destination retry/status handling. Do not claim a stream is live until a real output connection succeeds.
- Prefer direct device-to-destination publishing to avoid requiring a paid relay server; warn about bandwidth/CPU costs as destinations are added.

### Phase 3 — Scene editor and persistence
- Add free templates, text/image layers, banners, camera frame, positioning, scaling, visibility and scene switching.
- Store user scenes and destination settings securely; protect stream keys with platform secure storage.
- Add import/export for overlay assets with size/type limits.

### Phase 4 — Verification and store preparation
- Add Android unit/instrumentation tests and GitHub Actions for lint, typecheck, tests, debug APK and signed release AAB.
- Test on physical Android devices, including capture permission denial, app backgrounding, rotation, network loss, one destination failing, thermal throttling and stopping capture.
- Add privacy policy, data-safety disclosures, permission rationale, support contact, store screenshots and content ratings.
- Create a separate iOS implementation using ReplayKit and Apple's supported broadcast/capture APIs; validate App Store rules and entitlements independently.

## Acceptance gates

- Debug APK installs and opens on a physical Android phone.
- Screen capture and microphone consent are explicit and revocable.
- At least one RTMP destination receives a verifiable live stream.
- Two destinations receive the same live session concurrently, with separate status and failure handling.
- Scene edits are visible in encoded output, not only in local preview.
- Stream keys are not exposed in logs, crash reports or plaintext exports.
- CI produces a reproducible APK; release signing uses owner-supplied secrets.
- Store submission assets, privacy disclosures and policy checks are complete.

## Store approval and signing

Google Play and Apple App Store approval are external decisions and cannot be guaranteed by source code or CI. Release signing requires owner-controlled credentials. No signing keys, passwords, store account credentials or API secrets should be committed to this repository.

## Current status

This branch contains the audit and implementation plan only. No working native streaming engine or installable APK has yet been verified.
