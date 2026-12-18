# GameStream Hub — Native Streaming Build Plan

## Product decisions (2026-12-17)

- Product is a native mobile application, not a website/PWA.
- Launch audience: global.
- Business model: free. No subscriptions, paywalls, paid multistream limits, paid layout tools or mandatory in-app purchases.
- No advertising is required for the initial launch.
- Core streaming and creator tools must remain free. Any future optional monetisation would require a separate explicit product decision.

## Repository audit

The target repository is `xv1da/-xv1da-project-`, with `main` as its default branch. Work is isolated on `feature/native-streaming-rebuild`.

- The previous `App.tsx` was browser-oriented React despite React Native dependencies.
- No tracked `android/` directory, `ios/` directory or GitHub Actions workflow exists yet. A native APK/IPA cannot currently be built from this checkout.
- The former `useStreaming.ts` uses browser `getDisplayMedia` and `MediaRecorder`; it records WebM locally and does not publish RTMP/RTMPS.
- No genuine platform output connections exist in the old stream-start path.
- Stream keys require Android Keystore / iOS Keychain protection and must never enter logs or analytics.
- `xv1da/OmniRoute` is an AI gateway, not a video or RTMP routing engine.

## Current implementation progress

- Replaced the browser-oriented application screen with a React Native screen.
- Added the React Native `index.js` entry point.
- Added an opt-in diagnostic event collector and shareable text bug report.
- Added unit tests for diagnostic report content and basic credential/URL redaction.
- Added a GitHub Actions workflow to run diagnostic tests, lint, TypeScript typecheck and build a debug APK on pushes and pull requests.
- Removed 62 confirmed unused browser/PWA and web UI component files from this native branch; preserved reusable stream presets, app artwork and iOS reference files.
- Added the React Native 0.85 Android Gradle project, wrapper, application manifest, Kotlin activity/application classes and launcher resources.
- Added the RootEncoder 2.8.2 Android media library and a native React Native bridge for screen-capture consent, start/stop requests and per-destination status events.
- Added a foreground Android screen-streaming service using MediaProjection and RootEncoder's experimental MultiStream RTMP fan-out class. It uses `MixAudioSource` for microphone plus eligible game/media playback on Android 10+, with microphone-only fallback on older versions. The first CI debug APK build has succeeded; live RTMP delivery and lifecycle behavior remain unverified on physical devices.
- Connected native stream/permission status events to the opt-in diagnostic event whitelist. Arbitrary strings, URLs and raw exception text are excluded from diagnostic reports.
- Added Android build-output and local SDK paths to `.gitignore`.
- The initial report excludes credentials, destination URLs and user content by design.
- The studio screen explicitly states that live streaming is under development; it does not claim a stream is live.
- Changes are isolated to this feature branch. The default branch is untouched.

### Diagnostic foundation limitations

The first diagnostics implementation is intentionally small: events are held in memory for the current app session and shared only when the user taps the report button. It is not yet persistent across restarts and does not yet collect native crash traces, device model, OS build, encoder statistics or per-destination metrics. Those require the Android native project and native diagnostics integration.

## Core product workflows

1. Configure YouTube, Twitch, Facebook Live and custom RTMP/RTMPS destinations using provider-supported stream URLs and keys.
2. Preview phone screen capture, microphone and optional camera.
3. Build scenes with draggable/resizable camera, image, text, banner and overlay layers.
4. Choose resolution, frame rate, bitrate and audio options supported by the device/network.
5. Start/stop a live session and see per-destination connection/health state.
6. Save reusable scenes, overlays and banners locally.
7. Generate an opt-in diagnostic report after testing, with secrets excluded.

## Implementation sequence

### Phase 1 — Native application shell
- Commit a complete React Native Android project and reproducible Android build workflow.
- Keep browser-only UI dependencies out of the native app.
- Add app versioning, release channels and smoke tests.

### Phase 2 — Android capture and streaming engine
- Implement MediaProjection capture with explicit user consent and a foreground service/notification while capture is active.
- Implement camera/microphone capture, audio routing, orientation handling, lifecycle handling and thermal/battery safeguards.
- Composite scene layers into encoded output using a native rendering pipeline.
- Encode H.264 video and AAC audio using Android MediaCodec where supported.
- Publish to each destination through independent RTMP/RTMPS outputs, with per-destination retry/status handling. Never claim a stream is live until an output connection succeeds.
- Prefer direct device-to-destination publishing to avoid requiring a paid relay server; warn about bandwidth/CPU costs as destinations are added.

### Phase 3 — Free scene editor and persistence
- Add free templates, text/image layers, banners, camera frame, positioning, scaling, visibility and scene switching.
- Store scenes and destination settings securely; protect stream keys with secure platform storage.
- Add import/export for overlay assets with size/type limits.

### Phase 4 — Diagnostics and verification
- Persist opt-in logs safely; redact credentials and personal content.
- Add device model, OS version, app version, native crash traces, encoder metrics and per-destination state.
- Add report preview and explicit user-controlled share action.
- Add Android unit/instrumentation tests and GitHub Actions for lint, typecheck, tests and debug APK.
- Test on physical Android devices, including permission denial, app backgrounding, rotation, network loss, destination failure and thermal throttling.

### Phase 5 — Store preparation
- Add privacy policy, data-safety disclosures, permission rationale, support contact, store screenshots and content ratings.
- Create a separate iOS implementation using ReplayKit and Apple's supported broadcast/capture APIs; validate App Store rules and entitlements independently.

## Acceptance gates

- Debug APK installs and opens on a physical Android phone.
- Screen capture and microphone consent are explicit and revocable.
- At least one RTMP destination receives a verifiable live stream.
- Two destinations receive the same live session concurrently, with separate status and failure handling.
- Scene edits are visible in encoded output, not only local preview.
- Stream keys are not exposed in logs, crash reports or plaintext exports.
- Diagnostic reports are opt-in and exclude secrets.
- CI produces a reproducible APK; release signing uses owner-supplied secrets.
- Store submission assets, privacy disclosures and policy checks are complete.

## Store approval and signing

Google Play and Apple App Store approval are external decisions and cannot be guaranteed by source code or CI. Release signing requires owner-controlled credentials. No signing keys, passwords, store account credentials or API secrets should be committed to this repository.

## Current status

A React Native screen, initial in-memory diagnostic-report foundation, diagnostic unit tests, Android native project scaffold and a GitHub Actions test/debug-APK workflow are committed. The first Android CI build succeeded in run `50136454094` on commit `cfa03fdeeac68bf8eb4c27caa5e482b8ba947b1d`; it uploaded artifact `GameStreamHub-debug-apk` (44.6 MB, expires 2027-03-17). CI success confirms compilation and packaging, not physical-device installation or live RTMP delivery. A TypeScript `tsc --noEmit` check has been added to subsequent CI runs. The audio source now includes eligible game/media playback on Android 10+ plus microphone audio, with microphone-only fallback on older versions; this update is awaiting CI verification. The APK still needs on-device installation and streaming verification. Scene composition, robust reconnect/lifecycle behavior, persistent diagnostics, camera overlays, iOS implementation and store readiness remain outstanding.


## Omlet Arcade-inspired overlay requirements (confirmed 2026-12-18)

The user wants the in-game streaming overlay and viewer-facing stream layout to provide the same *type of capabilities* they valued in Omlet Arcade. Build an original GameStream Hub design and assets; do not copy Omlet's proprietary artwork or exact UI.

Required creator/editor capabilities:
- Full-screen scene/layout editor with draggable, resizable, repositionable and hide/show layers; save and reuse multiple scenes.
- Theme/skin presets, custom branding image/logo, watermark, social handles/links and a custom viewer message.
- Camera or gallery-image layer with position/size controls and camera enable/disable.
- Text, image, banner and frame layers; support welcome/farewell messages and configurable on-screen notices.
- Viewer-facing event widgets, including a donations/supporters board where the connected platform exposes permitted event data. Do not fabricate donation events or claim every platform supplies them.
- Preview the composed scene before going live, and verify that the exact same composition is rendered into the encoded RTMP video.
- A floating in-game control bubble/panel, with stream status/viewer count when available, chat access, microphone/camera controls, bitrate/connection health, drawing/annotation and a privacy shield that temporarily hides sensitive screen content.
- Streamer-side chat must remain readable while the game is foregrounded. Use a user-consented Android overlay permission, with movable/resizable/transparency controls and a way to dismiss it.
- Stream delay and per-platform welcome/chat/event capabilities only where the chosen output/provider actually supports them.

Product constraints:
- Keep creator layouts, themes and multistream functionality free; no paid overlay packs or paywalled editor features.
- Chat and event integrations are provider-specific and require official access/authentication where applicable. Implement and test providers individually; never imply universal chat/donation support.
- Do not mark the overlay complete until the user can edit a scene, see the real preview, view the same overlay on a second device receiving the live stream, and read a test viewer message while gameplay is foregrounded.

This is an original implementation target inspired by the historical Omlet Arcade feature set, not a promise of identical proprietary software.
